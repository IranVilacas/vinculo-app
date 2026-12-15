import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  Image,
  Modal,
} from 'react-native';
import { AuthScreen } from './src/components/AuthScreen';
import { MatchModal } from './src/components/MatchModal';
import { PremiumModal } from './src/components/PremiumModal';
import { ProfileCard } from './src/components/ProfileCard';
import { ProfileDetails } from './src/components/ProfileDetails';
import { ExploreScreen } from './src/components/ExploreScreen';
import { SettingsScreen } from './src/components/SettingsScreen';
import { currentUserMock, mockProfiles, mockReplies, openingMessages } from './src/data/mock';
import {
  canLike,
  clampDistanceKm,
  FREE_MAX_DISTANCE_KM,
  WORLD_MAX_DISTANCE_KM,
  createMatch,
  filterProfiles,
  initials,
  isPremium,
  remainingLikes,
  shouldMatch,
} from './src/domain/logic';
import { exploreCategoryById, matchesExploreCategory } from './src/domain/explore';
import { defaultSettings, formatDistance, tierForPlan } from './src/domain/settings';
import type {
  AppSettings,
  CurrentUser,
  Match,
  Message,
  PlanId,
  Preferences,
  PremiumTier,
  Profile,
  ReportBlock,
  Subscription,
  Swipe,
  SwipeAction,
} from './src/domain/types';
import { maskEmail, maskPhone } from './src/domain/auth';
import { getBackendMode } from './src/lib/supabase';
import {
  getCurrentAuthUser,
  handleAuthCallbackUrl,
  onAuthStateChange,
  restoreMockSession,
  signOut as signOutAuth,
  type AuthResult,
  type AuthUserSummary,
} from './src/services/auth';
import { listDiscoveryProfiles, listWhoLikedMe } from './src/services/discovery';
import { uploadProfilePhotos } from './src/services/photos';
import { addProfilePhotos, MAX_PROFILE_PHOTOS, moveProfilePhoto, normalizeProfilePhotos, removeProfilePhoto, setPrimaryProfilePhoto } from './src/domain/photos';
import { listMatches } from './src/services/matches';
import {
  listMessages,
  markMessagesRead,
  sendMessage as sendMessageService,
  subscribeToMessages,
} from './src/services/messages';
import {
  getOwnPreferences,
  getOwnProfile,
  saveOwnPreferences,
  upsertOwnProfile,
} from './src/services/profiles';
import { blockProfile, listBlockedProfileIds, reportProfile } from './src/services/safety';
import { getOwnSubscription } from './src/services/subscriptions';
import { listOwnSwipes, recordSwipe } from './src/services/swipes';
import { darkTheme, getAppTheme, type AppTheme } from './src/theme';

const backendMode = getBackendMode();
const isSupabaseMode = backendMode === 'supabase';

function birthDateForAge(age: number): string {
  const today = new Date();
  const birth = new Date(Date.UTC(today.getUTCFullYear() - age, today.getUTCMonth(), today.getUTCDate()));
  return birth.toISOString().slice(0, 10);
}

function errorText(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

type Tab = 'discover' | 'explore' | 'likes' | 'chat' | 'profile' | 'safety' | 'settings';
type DiscoverMode = 'for-you' | 'group' | 'double';

export default function App() {
  const [authenticated, setAuthenticated] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUserSummary | null>(null);
  const [authRestoring, setAuthRestoring] = useState(true);
  const [tab, setTab] = useState<Tab>('discover');
  const [user, setUser] = useState<CurrentUser>(currentUserMock);
  const [preferences, setPreferences] = useState<Preferences>({
    minAge: 24,
    maxAge: 40,
    maxDistanceKm: FREE_MAX_DISTANCE_KM,
    intention: 'todas',
    interest: '',
  });
  const [swipes, setSwipes] = useState<Swipe[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [subscription, setSubscription] = useState<Subscription>({ plan: 'free', active: false, simulated: true });
  const [reportsBlocks, setReportsBlocks] = useState<ReportBlock[]>([]);
  const [premiumVisible, setPremiumVisible] = useState(false);
  const [matchProfile, setMatchProfile] = useState<Profile | null>(null);
  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [chatSearch, setChatSearch] = useState('');
  const [photoViewerIndex, setPhotoViewerIndex] = useState<number | null>(null);
  const [likesFilter, setLikesFilter] = useState<'type'|'recent'|'distance'|'online'>('type');
  const [locationSearch, setLocationSearch] = useState('');
  const [locationStatus, setLocationStatus] = useState('Localização manual: Rio das Ostras, RJ, Brasil');
  const [discoverMode, setDiscoverMode] = useState<DiscoverMode>('for-you');
  const [filtersVisible, setFiltersVisible] = useState(false);
  const [detailProfile, setDetailProfile] = useState<Profile | null>(null);
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [pendingPremiumTier, setPendingPremiumTier] = useState<PremiumTier>('plus');
  const [exploreCategoryId, setExploreCategoryId] = useState<string | null>(null);
  const [themeLoaded, setThemeLoaded] = useState(false);
  const [discoveryProfiles, setDiscoveryProfiles] = useState<Profile[]>([]);
  const [whoLiked, setWhoLiked] = useState<Profile[]>([]);
  const [matchProfiles, setMatchProfiles] = useState<Record<string, Profile>>({});
  const [backendLoading, setBackendLoading] = useState(false);
  const [backendLoaded, setBackendLoaded] = useState(false);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [discoveryLocation, setDiscoveryLocation] = useState<CurrentUser['location'] | null>(null);
  const [remoteRemainingLikes, setRemoteRemainingLikes] = useState<number | null>(null);
  const [lastMatchId, setLastMatchId] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const backendLoadUserRef = useRef<string | null>(null);
  const preferencesSaveReadyRef = useRef(false);
  const appTheme = getAppTheme(settings.darkMode);
  const styles = useMemo(() => createStyles(appTheme), [settings.darkMode]);

  const seen = useMemo(() => new Set(swipes.map((swipe) => swipe.toProfileId)), [swipes]);
  const blocked = useMemo(
    () => new Set(reportsBlocks.filter((item) => item.kind === 'block').map((item) => item.profileId)),
    [reportsBlocks],
  );
  const premium = isPremium(subscription);
  const effectivePreferences = useMemo<Preferences>(
    () => ({
      ...preferences,
      expandDistance: settings.expandDistance,
      expandAge: settings.expandAge,
      minPhotos: premium ? settings.minPhotos : 0,
      requireBio: settings.requireBio, // bio/filtro de bio liberado no grátis
      maxDistanceKm: clampDistanceKm(preferences.maxDistanceKm, premium),
      selectedInterests: premium ? settings.selectedInterests : [],
      selectedLanguages: premium ? settings.selectedLanguages : [],
      premiumPreferences: premium ? settings.premiumPreferences : {},
    }),
    [preferences, premium, settings],
  );
  const baseDeck = useMemo(
    () =>
      isSupabaseMode
        ? discoveryProfiles.filter((profile) => !seen.has(profile.id) && !blocked.has(profile.id))
        : filterProfiles(mockProfiles, effectivePreferences, seen, blocked),
    [blocked, discoveryProfiles, effectivePreferences, seen],
  );
  const deck = useMemo(
    () => baseDeck.filter((profile) => matchesExploreCategory(profile, exploreCategoryId)),
    [baseDeck, exploreCategoryId],
  );
  const currentProfile = deck[0];
  const likesLeft = remoteRemainingLikes ?? remainingLikes(swipes, subscription);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem('vinculo.theme.darkMode.v1')
      .then((value) => {
        if (active && (value === 'true' || value === 'false')) {
          setSettings((previous) => ({ ...previous, darkMode: value === 'true' }));
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setThemeLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!themeLoaded) return;
    AsyncStorage.setItem('vinculo.theme.darkMode.v1', String(settings.darkMode)).catch(() => undefined);
  }, [settings.darkMode, themeLoaded]);

  useEffect(()=>{void (async()=>{try{const saved=await AsyncStorage.getItem('vinculo.profile.photos.v2');const legacy=await AsyncStorage.getItem('vinculo.profile.photo.v1');const parsed=saved?JSON.parse(saved):null;const photos=normalizeProfilePhotos(Array.isArray(parsed)?parsed:[],legacy);if(photos.length)setUser(p=>normalizeProfilePhotos(p.photoUrls,p.photoUrl).length?p:{...p,photoUrl:photos[0],photoUrls:photos});}catch{}})();},[]);
  async function refreshWhoLiked(){ if(!premium){setWhoLiked([]);return;} try{setWhoLiked(await listWhoLikedMe());}catch{setWhoLiked([]);} }
  useEffect(()=>{ if(tab==='likes') void refreshWhoLiked(); },[tab,premium]);
  const profilePhotos = normalizeProfilePhotos(user.photoUrls, user.photoUrl);
  async function persistProfilePhotos(photos: string[], message: string) {
    const normalized = normalizeProfilePhotos(photos, photos[0]);
    const next = { ...user, photoUrl: normalized[0], photoUrls: normalized };
    setUser(next);
    await AsyncStorage.multiSet([
      ['vinculo.profile.photos.v2', JSON.stringify(normalized)],
      ['vinculo.profile.photo.v1', normalized[0] ?? ''],
    ]).catch(() => undefined);
    if (isSupabaseMode) await saveProfile(next, false);
    Alert.alert('Galeria atualizada', message);
  }
  async function addProfilePhotosFromGallery() {
    const remaining = MAX_PROFILE_PHOTOS - profilePhotos.length;
    if (remaining <= 0) { Alert.alert('Limite atingido', 'Sua galeria já tem 10 fotos. Remova uma para adicionar outra.'); return; }
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { Alert.alert('Permissão necessária', 'Autorize acesso às fotos para montar sua galeria.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      orderedSelection: true,
      quality: 0.85,
    });
    if (result.canceled || !result.assets.length) return;
    const uploaded = await uploadProfilePhotos(result.assets.slice(0, remaining).map((asset) => asset.uri));
    const nextPhotos = addProfilePhotos(profilePhotos, uploaded);
    await persistProfilePhotos(nextPhotos, `${nextPhotos.length} de 10 fotos. A primeira é sua foto principal.`);
  }
  async function updateGallery(photos: string[], message: string) {
    setPhotoViewerIndex(null);
    await persistProfilePhotos(photos, message);
  }

  async function refreshMatchesAndMessages() {
    const matchRows = await listMatches();
    setMatches(matchRows.map((item) => item.match));
    setMatchProfiles((previous) => {
      const next = { ...previous };
      for (const item of matchRows) next[item.profile.id] = item.profile;
      return next;
    });
    const messageGroups = await Promise.all(
      matchRows.map((item) => listMessages(item.match.id).catch(() => [])),
    );
    setMessages(messageGroups.flat());
    return matchRows;
  }

  async function refreshDiscovery(
    nextPreferences: Preferences = preferences,
    nextLocation: CurrentUser['location'] | null = discoveryLocation,
  ) {
    const profiles = await listDiscoveryProfiles({
      preferences: nextPreferences,
      discoveryLocation: nextLocation ?? undefined,
      limit: 50,
    });
    setDiscoveryProfiles(profiles);
    return profiles;
  }

  async function loadSupabaseData(
    result: AuthResult,
    signupProfile?: { name: string; age: number },
    force = false,
  ) {
    if (!isSupabaseMode) return;
    if (!force && backendLoadUserRef.current === result.user.id) return;
    backendLoadUserRef.current = result.user.id;
    setBackendLoading(true);
    setBackendError(null);
    try {
      let ownProfile = await getOwnProfile();
      const profileName = signupProfile?.name ?? result.user.displayName;
      const profileAge = signupProfile?.age ?? result.user.age;
      if (!ownProfile && profileName && profileAge) {
        ownProfile = await upsertOwnProfile({
          displayName: profileName,
          birthDate: birthDateForAge(profileAge),
          bio: user.bio,
          intention: user.intention,
          interests: user.interests,
          location: user.location,
          photoUrl: profilePhotos[0] ?? null,
          photoUrls: profilePhotos,
        });
      }
      if (ownProfile) setUser(ownProfile);
      else {
        setUser((previous) => ({ ...previous, id: result.user.id }));
        setBackendError(
          'Complete seu perfil para continuar. A descoberta só abre após a verificação adulta.',
        );
      }

      const [ownPreferences, ownSubscription, ownSwipes, blockedIds] = await Promise.all([
        getOwnPreferences().catch(() => preferences),
        getOwnSubscription().catch(() => subscription),
        listOwnSwipes().catch(() => []),
        listBlockedProfileIds().catch(() => []),
      ]);
      setPreferences(ownPreferences);
      setSubscription(ownSubscription);
      setSwipes(ownSwipes);
      setReportsBlocks(
        blockedIds.map((profileId) => ({
          id: `block-${profileId}`,
          profileId,
          kind: 'block' as const,
          reason: 'Bloqueio solicitado pelo usuário',
          createdAt: new Date().toISOString(),
        })),
      );
      await refreshMatchesAndMessages().catch(() => undefined);

      if (ownProfile?.adultVerified) {
        await refreshDiscovery(ownPreferences, discoveryLocation);
      } else {
        setDiscoveryProfiles([]);
        if (ownProfile) {
          setBackendError(
            'Perfil criado no Supabase. A descoberta e os swipes abrem após a verificação adulta; no teste, um administrador precisa marcar is_adult_verified.',
          );
        }
      }
      setBackendLoaded(true);
      preferencesSaveReadyRef.current = true;
    } catch (error) {
      backendLoadUserRef.current = null;
      setBackendError(errorText(error, 'Não foi possível carregar seus dados do Supabase.'));
    } finally {
      setBackendLoading(false);
    }
  }

  function applyAuthenticated(result: AuthResult, profile?: { name: string; age: number }) {
    setAuthUser(result.user);
    setAuthenticated(true);
    if (profile) setUser((previous) => ({ ...previous, id: result.user.id, name: profile.name, age: profile.age }));
    else setUser((previous) => ({ ...previous, id: result.user.id }));
    setSettings((previous) => ({
      ...previous,
      emailVerified: result.user.emailConfirmed,
      phoneVerified: result.user.phoneConfirmed,
    }));
    if (result.source === 'supabase') {
      void loadSupabaseData(result, profile);
    }
    if (result.source === 'mock') {
      const method = result.method ?? (result.user.phone ? 'phone' : 'email');
      const value = method === 'phone' ? result.user.phone : result.user.email;
      if (value) {
        AsyncStorage.setItem(
          'vinculo.auth.mock.v1',
          JSON.stringify({ method, value, name: profile?.name ?? user.name, age: profile?.age ?? user.age }),
        ).catch(() => undefined);
      }
    }
  }

  useEffect(() => {
    let active = true;
    async function restoreAuth() {
      try {
        if (getBackendMode() === 'supabase') {
          const initialUrl = await Linking.getInitialURL();
          if (initialUrl) {
            const callbackResult = await handleAuthCallbackUrl(initialUrl);
            if (active && callbackResult) applyAuthenticated(callbackResult);
          }
          const current = await getCurrentAuthUser();
          if (active && current) {
            applyAuthenticated({
              source: 'supabase',
              user: current,
              session: null,
              needsEmailConfirmation: false,
              needsPhoneConfirmation: false,
              method: current.phoneConfirmed ? 'phone' : 'email',
            });
          }
        } else {
          const saved = await AsyncStorage.getItem('vinculo.auth.mock.v1');
          if (active && saved) {
            const parsed = JSON.parse(saved) as { method?: string; value?: string; name?: string; age?: number };
            if ((parsed.method === 'email' || parsed.method === 'phone') && parsed.value) {
              const result = restoreMockSession(
                {
                  method: parsed.method,
                  value: parsed.value,
                  masked: parsed.method === 'email' ? maskEmail(parsed.value) : maskPhone(parsed.value),
                },
                { displayName: parsed.name, age: parsed.age },
              );
              applyAuthenticated(result, {
                name: parsed.name || currentUserMock.name,
                age: parsed.age || currentUserMock.age,
              });
            }
          }
        }
      } catch {
        // Sessão inválida/expirada: volta para a tela de login sem travar o app.
        if (active) {
          setAuthenticated(false);
          setAuthUser(null);
        }
      } finally {
        if (active) setAuthRestoring(false);
      }
    }
    void restoreAuth();

    const unsubscribe = onAuthStateChange((event, session) => {
      if (!active || getBackendMode() !== 'supabase') return;
      if (event === 'SIGNED_OUT' || !session) {
        setAuthenticated(false);
        setAuthUser(null);
        return;
      }
      void getCurrentAuthUser().then((current) => {
        if (active && current) {
          applyAuthenticated({
            source: 'supabase',
            user: current,
            session,
            needsEmailConfirmation: false,
            needsPhoneConfirmation: false,
            method: current.phoneConfirmed ? 'phone' : 'email',
          });
        }
      });
    });
    const linkingSubscription = Linking.addEventListener('url', ({ url }) => {
      void handleAuthCallbackUrl(url)
        .then((result) => {
          if (active && result) applyAuthenticated(result);
        })
        .catch((error: unknown) => {
          Alert.alert('Link de confirmação', error instanceof Error ? error.message : 'Peça um novo código no app.');
        });
    });
    return () => {
      active = false;
      unsubscribe();
      linkingSubscription.remove();
    };
    // Restauração única na abertura; applyAuthenticated usa estado inicial do perfil mock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isSupabaseMode || !authenticated || !backendLoaded || !preferencesSaveReadyRef.current) {
      return undefined;
    }
    const timer = setTimeout(() => {
      void saveOwnPreferences(preferences, discoveryLocation ?? undefined).catch(() => undefined);
      if (user.adultVerified) {
        void refreshDiscovery(preferences, discoveryLocation).catch((error: unknown) => {
          setBackendError(errorText(error, 'Não foi possível atualizar a descoberta.'));
        });
      }
    }, 600);
    return () => clearTimeout(timer);
    // refreshDiscovery usa os valores passados explicitamente.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authenticated, backendLoaded, discoveryLocation, preferences, user.adultVerified]);

  useEffect(() => {
    if (!isSupabaseMode || !authenticated || !activeMatchId) return undefined;
    let active = true;
    void listMessages(activeMatchId)
      .then((rows) => {
        if (!active) return;
        setMessages((previous) => [
          ...previous.filter((message) => message.matchId !== activeMatchId),
          ...rows,
        ]);
      })
      .catch(() => undefined);
    void markMessagesRead(activeMatchId)
      .then(() => {
        if (active) {
          setMatches((previous) =>
            previous.map((match) => (match.id === activeMatchId ? { ...match, unread: 0 } : match)),
          );
        }
      })
      .catch(() => undefined);
    const unsubscribe = subscribeToMessages(activeMatchId, (message) => {
      setMessages((previous) =>
        previous.some((item) => item.id === message.id) ? previous : [...previous, message],
      );
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [activeMatchId, authenticated]);

  function openPremium(tier: PremiumTier = settings.premiumTier) {
    setPendingPremiumTier(tier);
    setSettings((previous) => ({ ...previous, premiumTier: tier }));
    setPremiumVisible(true);
  }

  async function handleSwipe(
    action: SwipeAction,
    profile: Profile | undefined = currentProfile,
  ): Promise<boolean> {
    if (!profile || actionBusy) return false;
    const targetProfile = profile;
    if (action !== 'pass' && likesLeft <= 0) {
      openPremium();
      return false;
    }

    if (isSupabaseMode) {
      setActionBusy(true);
      try {
        const result = await recordSwipe(targetProfile.id, action, targetProfile);
        setRemoteRemainingLikes(
          Number.isFinite(result.remainingLikes) ? result.remainingLikes : null,
        );
        setSwipes((previous) =>
          previous.some((swipe) => swipe.toProfileId === targetProfile.id)
            ? previous
            : [
                ...previous,
                {
                  id: `${Date.now()}-${targetProfile.id}`,
                  fromUserId: user.id,
                  toProfileId: targetProfile.id,
                  action,
                  createdAt: new Date().toISOString(),
                },
              ],
        );
        setDiscoveryProfiles((previous) => previous.filter((item) => item.id !== targetProfile.id));
        setDetailProfile((previous) => (previous?.id === targetProfile.id ? null : previous));
        if (result.matched && result.matchId) {
          setLastMatchId(result.matchId);
          setMatchProfiles((previous) => ({ ...previous, [targetProfile.id]: targetProfile }));
          await refreshMatchesAndMessages().catch(() => undefined);
          setMatchProfile(targetProfile);
        }
        return result.matched;
      } catch (error) {
        const message = errorText(error, 'Não foi possível registrar sua escolha.');
        if (/limite gratuito/i.test(message)) openPremium();
        else Alert.alert('Não foi possível continuar', message);
        return false;
      } finally {
        setActionBusy(false);
      }
    }

    const swipe: Swipe = {
      id: `${Date.now()}-${targetProfile.id}`,
      fromUserId: user.id,
      toProfileId: targetProfile.id,
      action,
      createdAt: new Date().toISOString(),
    };
    setSwipes((previous) => [...previous, swipe]);

    const matched =
      shouldMatch(action, targetProfile) &&
      !matches.some((match) => match.profileId === targetProfile.id);
    if (matched) {
      const match = createMatch(targetProfile);
      setLastMatchId(match.id);
      setMatches((previous) => [match, ...previous]);
      setMessages((previous) => [...previous, ...openingMessages(match.id, targetProfile.name)]);
      setMatchProfile(targetProfile);
    }
    setDetailProfile((previous) => (previous?.id === targetProfile.id ? null : previous));
    return matched;
  }

  function undoLastSwipe() {
    if (isSupabaseMode) {
      Alert.alert(
        'Desfazer indisponível',
        'Swipes reais ficam registrados no servidor e não podem ser desfeitos nesta versão.',
      );
      return;
    }
    const last = swipes[swipes.length - 1];
    if (!last) {
      Alert.alert('Nada para desfazer', 'Arraste ou use os botões para avaliar o primeiro perfil.');
      return;
    }
    setSwipes((previous) => previous.slice(0, -1));
    setMatches((previous) => previous.filter((match) => match.profileId !== last.toProfileId));
    setMessages((previous) => previous.filter((message) => message.matchId !== `match-${last.toProfileId}`));
  }

  async function messageCurrentProfile(profile: Profile | undefined = currentProfile) {
    if (!profile) return;
    const targetProfile = profile;
    const existing = matches.find((match) => match.profileId === targetProfile.id);
    if (existing) {
      setDetailProfile(null);
      setActiveMatchId(existing.id);
      setTab('chat');
      return;
    }
    if (likesLeft <= 0) {
      openPremium();
      return;
    }
    const matched = await handleSwipe('super', targetProfile);
    if (!matched) {
      Alert.alert('Mensagem após o match', 'Enviamos um Super Curtir. A conversa abre quando houver match mútuo.');
    }
  }

  function selectDiscoverMode(mode: DiscoverMode) {
    setDiscoverMode(mode);
    if (mode === 'for-you') {
      setPreferences((previous) => ({ ...previous, maxDistanceKm: premium ? WORLD_MAX_DISTANCE_KM : FREE_MAX_DISTANCE_KM }));
    }
    if (mode === 'group' || mode === 'double') {
      Alert.alert(mode === 'group' ? 'Rolês em grupo' : 'Encontro duplo', 'Modo social do Vínculo em preparação. Por enquanto, continue no Pra você com perfis individuais e verificação adulta.');
    }
  }

  function subscribe(plan: Exclude<PlanId, 'free'>) {
    if (isSupabaseMode) {
      setPremiumVisible(false);
      Alert.alert(
        'Premium ainda não disponível para compra',
        'Com o Supabase conectado, o Premium só é ativado após compra na loja oficial e validação do recibo no servidor.',
      );
      return;
    }
    const tier = pendingPremiumTier ?? tierForPlan(plan);
    setSubscription({ plan, tier, active: true, startedAt: new Date().toISOString(), simulated: true });
    setSettings((previous) => ({ ...previous, premiumTier: tier }));
    setPremiumVisible(false);
    Alert.alert('Premium simulado ativado', `Vínculo ${tier.toUpperCase()} demonstrativo. Nenhuma cobrança real foi feita neste MVP.`);
  }

  function signOut() {
    void signOutAuth().catch(() => undefined);
    AsyncStorage.removeItem('vinculo.auth.mock.v1').catch(() => undefined);
    backendLoadUserRef.current = null;
    preferencesSaveReadyRef.current = false;
    setAuthenticated(false);
    setAuthUser(null);
    setBackendLoaded(false);
    setBackendError(null);
    setDiscoveryProfiles([]);
    setMatchProfiles({});
    setMatches([]);
    setMessages([]);
    setSwipes([]);
    setReportsBlocks([]);
    setRemoteRemainingLikes(null);
    setDiscoveryLocation(null);
    setSettings((previous) => ({ ...previous, emailVerified: false, phoneVerified: false }));
    setTab('discover');
    setDetailProfile(null);
    setPremiumVisible(false);
  }

  function deleteAccount() {
    if (isSupabaseMode) {
      Alert.alert(
        'Exclusão ainda não automatizada',
        'A exclusão real da conta precisa de uma função de servidor e confirmação de identidade. Por segurança, ela não foi simulada com o Supabase conectado.',
      );
      return;
    }
    setUser(currentUserMock);
    setPreferences({ minAge: 24, maxAge: 40, maxDistanceKm: FREE_MAX_DISTANCE_KM, intention: 'todas', interest: '' });
    setSettings(defaultSettings);
    setSwipes([]);
    setMatches([]);
    setMessages([]);
    setSubscription({ plan: 'free', active: false, simulated: true });
    setReportsBlocks([]);
    setActiveMatchId(null);
    setExploreCategoryId(null);
    setLocationSearch('');
    setLocationStatus('Localização manual: Rio das Ostras, RJ, Brasil');
    signOut();
  }

  async function saveProfile(nextUser: CurrentUser = user, showAlert = true) {
    if (!isSupabaseMode) {
      if (showAlert) Alert.alert('Perfil salvo localmente', 'Modo demonstração: nenhum dado foi enviado.');
      return;
    }
    if (actionBusy) return;
    setActionBusy(true);
    try {
      const saved = await upsertOwnProfile({
        displayName: nextUser.name,
        birthDate: nextUser.birthDate ?? birthDateForAge(nextUser.age),
        bio: nextUser.bio,
          photoUrl: normalizeProfilePhotos(nextUser.photoUrls, nextUser.photoUrl)[0] ?? null,
          photoUrls: normalizeProfilePhotos(nextUser.photoUrls, nextUser.photoUrl),
        occupation: nextUser.occupation,
        intention: nextUser.intention,
        interests: nextUser.interests,
        values: nextUser.values,
        prompts: nextUser.prompts,
        location: nextUser.location,
        latitudeApprox:
          typeof nextUser.location.latitude === 'number'
            ? Math.round(nextUser.location.latitude * 100) / 100
            : null,
        longitudeApprox:
          typeof nextUser.location.longitude === 'number'
            ? Math.round(nextUser.location.longitude * 100) / 100
            : null,
      });
      setUser(saved);
      setBackendError(
        saved.adultVerified
          ? null
          : 'Perfil salvo no Supabase. A descoberta abre após a verificação adulta.',
      );
      if (saved.adultVerified) await refreshDiscovery(preferences, discoveryLocation);
      if (showAlert) Alert.alert('Perfil salvo', 'Suas informações foram salvas no Supabase.');
    } catch (error) {
      Alert.alert('Não foi possível salvar', errorText(error, 'Tente novamente.'));
    } finally {
      setActionBusy(false);
    }
  }

  async function useCurrentLocation() {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (permission.status !== 'granted') {
      setLocationStatus('Permissão negada. Você pode continuar com a localização manual.');
      return;
    }

    const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Lowest });
    const places = await Location.reverseGeocodeAsync(position.coords);
    const place = places[0];
    const city = place?.city ?? place?.subregion ?? 'Sua região';
    const state = place?.region ?? '';
    const country = place?.country ?? '';
    const location = {
      city,
      state,
      country,
      latitude: Math.round(position.coords.latitude * 100) / 100,
      longitude: Math.round(position.coords.longitude * 100) / 100,
    };
    const nextUser = { ...user, location };
    setUser(nextUser);
    setDiscoveryLocation(null);
    setLocationStatus(`Perto de ${city}${state ? `, ${state}` : ''}${country ? `, ${country}` : ''} · localização aproximada`);
    if (isSupabaseMode) await saveProfile(nextUser, false);
  }

  function applyWorldLocation(queryOverride?: string) {
    if (!premium) {
      openPremium();
      return;
    }
    const query = (queryOverride ?? locationSearch).trim();
    if (!query) return;
    const found = (isSupabaseMode ? discoveryProfiles : mockProfiles).find((profile) =>
      [profile.location.city, profile.location.state, profile.location.country]
        .join(' ')
        .toLowerCase()
        .includes(query.toLowerCase()),
    );
    const location = found?.location ?? { city: query, state: '', country: '' };
    setDiscoveryLocation(location);
    setSettings((previous) => ({ ...previous, passportMode: true }));
    setLocationStatus(
      `Descoberta em ${location.city}${location.state ? `, ${location.state}` : ''}${location.country ? `, ${location.country}` : ''}`,
    );
    Alert.alert('Localização atualizada', 'A descoberta Premium será atualizada pelo servidor.');
  }

  async function reportOrBlock(kind: 'report' | 'block', profile: Profile | undefined = currentProfile) {
    if (!profile || actionBusy) return;
    const targetProfile = profile;
    if (isSupabaseMode) {
      setActionBusy(true);
      try {
        if (kind === 'block') {
          await blockProfile(targetProfile.id);
          setReportsBlocks((previous) => [
            ...previous.filter((item) => !(item.kind === 'block' && item.profileId === targetProfile.id)),
            {
              id: `block-${targetProfile.id}`,
              profileId: targetProfile.id,
              kind,
              reason: 'Bloqueio solicitado pelo usuário',
              createdAt: new Date().toISOString(),
            },
          ]);
          setDiscoveryProfiles((previous) => previous.filter((item) => item.id !== targetProfile.id));
          await refreshMatchesAndMessages().catch(() => undefined);
        } else {
          const report = await reportProfile(
            targetProfile.id,
            'Denúncia enviada pelo aplicativo',
            'Revisar perfil e conversa conforme a política de segurança.',
          );
          setReportsBlocks((previous) => [...previous, report]);
        }
        Alert.alert(
          kind === 'block' ? 'Perfil bloqueado' : 'Denúncia registrada',
          kind === 'block'
            ? 'O perfil foi bloqueado e não aparecerá novamente.'
            : 'A denúncia foi registrada para moderação.',
        );
        if (kind === 'block') {
          setDetailProfile((previous) => (previous?.id === targetProfile.id ? null : previous));
        }
      } catch (error) {
        Alert.alert('Não foi possível concluir', errorText(error, 'Tente novamente.'));
      } finally {
        setActionBusy(false);
      }
      return;
    }

    setReportsBlocks((previous) => [
      ...previous,
      {
        id: `${Date.now()}-${kind}`,
        profileId: targetProfile.id,
        kind,
        reason: kind === 'block' ? 'Bloqueio solicitado pelo usuário' : 'Denúncia simulada para moderação',
        createdAt: new Date().toISOString(),
      },
    ]);
    Alert.alert(
      kind === 'block' ? 'Perfil bloqueado' : 'Denúncia registrada',
      'Ação simulada localmente no modo demonstração.',
    );
    if (kind === 'block') {
      setDetailProfile((previous) => (previous?.id === targetProfile.id ? null : previous));
    }
  }

  async function sendMessage() {
    if (!activeMatchId || !draft.trim() || actionBusy) return;
    const text = draft.trim();
    if (isSupabaseMode) {
      setActionBusy(true);
      try {
        const message = await sendMessageService(activeMatchId, text);
        setDraft('');
        setMessages((previous) =>
          previous.some((item) => item.id === message.id) ? previous : [...previous, message],
        );
      } catch (error) {
        Alert.alert('Mensagem não enviada', errorText(error, 'Tente novamente.'));
      } finally {
        setActionBusy(false);
      }
      return;
    }

    setDraft('');
    setMessages((previous) => [
      ...previous,
      { id: `${Date.now()}-me`, matchId: activeMatchId, sender: 'me', text, createdAt: new Date().toISOString() },
    ]);
    setTimeout(() => {
      const reply = mockReplies[Math.floor(Math.random() * mockReplies.length)];
      setMessages((previous) => [
        ...previous,
        { id: `${Date.now()}-them`, matchId: activeMatchId, sender: 'them', text: reply, createdAt: new Date().toISOString() },
      ]);
    }, 900);
  }

  if (authRestoring) {
    return (
      <SafeAreaView style={styles.auth}>
        <StatusBar style={settings.darkMode ? 'light' : 'dark'} />
        <Text style={styles.logo}>♥ Vínculo</Text>
        <ActivityIndicator color={appTheme.colors.primary} size="large" style={{ marginTop: 28 }} />
        <Text style={styles.authText}>Verificando sua sessão...</Text>
      </SafeAreaView>
    );
  }

  if (!authenticated) {
    return (
      <>
        <StatusBar style={settings.darkMode ? 'light' : 'dark'} />
        <AuthScreen
          theme={appTheme}
          initialName={user.name}
          initialAge={user.age}
          onAuthenticated={(result, profile) => applyAuthenticated(result, profile)}
        />
      </>
    );
  }

  const likedMeProfiles = premium ? whoLiked : (isSupabaseMode ? [] : mockProfiles.filter((profile) => profile.likesYou));
  const likedMeCount = premium ? whoLiked.length : (isSupabaseMode ? 3 : likedMeProfiles.length);
  const bottomTabs: Array<{ key: Tab; icon: string; label: string; badge?: number }> = [
    { key: 'discover', icon: '♨', label: 'Deslizar' },
    { key: 'explore', icon: '◎', label: 'Explorar' },
    { key: 'likes', icon: '♡', label: 'Curtidas', badge: likedMeCount },
    { key: 'chat', icon: '◌', label: 'Chat', badge: matches.reduce((total, match) => total + match.unread, 0) },
    { key: 'profile', icon: initials(user.name), label: 'Perfil' },
  ];

  const filterPanel = (
    <ScrollView style={styles.filterPanel} contentContainerStyle={styles.filterPanelContent} showsVerticalScrollIndicator={false}>
      <View style={styles.filterHeader}>
        <View style={styles.flex}>
          <Text style={styles.sectionTitle}>Filtros e localização</Text>
          <Text style={styles.muted}>{locationStatus}</Text>
          {backendError ? <Text style={styles.muted}>{backendError}</Text> : null}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Fechar filtros" style={styles.closeButton} onPress={() => setFiltersVisible(false)}>
          <Text style={styles.closeButtonText}>×</Text>
        </Pressable>
      </View>

      <View style={styles.row}>
        <Pressable style={styles.smallButton} onPress={useCurrentLocation}>
          <Text style={styles.smallButtonText}>⌖ Minha localização</Text>
        </Pressable>
        <Pressable style={styles.smallButtonLight} onPress={() => openPremium()}>
          <Text style={styles.smallButtonLightText}>{premium ? 'Premium ativo' : `♥ ${likesLeft}/30 · Premium`}</Text>
        </Pressable>
      </View>

      <View style={styles.row}>
        <TextInput
          style={[styles.input, styles.flex]}
          placeholder="País, estado, cidade ou local"
        placeholderTextColor={appTheme.colors.muted}
          value={locationSearch}
          onChangeText={setLocationSearch}
        />
        <Pressable style={styles.smallButton} onPress={() => applyWorldLocation()}>
          <Text style={styles.smallButtonText}>{premium ? 'Aplicar' : '🔒 Aplicar'}</Text>
        </Pressable>
      </View>

      <Text style={styles.muted}>Idade {preferences.minAge}–{preferences.maxAge} · até {formatDistance(preferences.maxDistanceKm, settings.distanceUnit).replace(' de distância', '')}</Text>
      <View style={styles.row}>
        <Pressable style={styles.chipButton} onPress={() => { setPreferences((previous) => ({ ...previous, maxDistanceKm: FREE_MAX_DISTANCE_KM })); void useCurrentLocation(); }}>
          <Text>Até 130 km</Text>
        </Pressable>
        <Pressable style={styles.chipButton} onPress={() => { if (!premium) { openPremium('plus'); return; } setPreferences((previous) => ({ ...previous, maxDistanceKm: WORLD_MAX_DISTANCE_KM })); }}>
          <Text>{premium ? 'Mundo todo' : '🔒 Mundo todo Plus'}</Text>
        </Pressable>
        <Pressable
          style={styles.chipButton}
          onPress={() =>
            setPreferences({
              ...preferences,
              intention: preferences.intention === 'relacionamento-serio' ? 'todas' : 'relacionamento-serio',
            })
          }
        >
          <Text>{preferences.intention === 'relacionamento-serio' ? 'Só sério ✓' : 'Só sério'}</Text>
        </Pressable>
      </View>
      <TextInput
        style={styles.input}
        placeholder="Filtrar por interesse: anime, praia, tecnologia..." placeholderTextColor={appTheme.colors.muted}
        value={preferences.interest}
        onChangeText={(interest) => setPreferences({ ...preferences, interest })}
      />

      {currentProfile && tab === 'discover' && (
        <View style={styles.rowCenter}>
          <Pressable onPress={() => reportOrBlock('report')}><Text style={styles.link}>Denunciar perfil</Text></Pressable>
          <Pressable onPress={() => reportOrBlock('block')}><Text style={styles.link}>Bloquear perfil</Text></Pressable>
        </View>
      )}
    </ScrollView>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style={settings.darkMode ? 'light' : 'dark'} />

      {tab === 'discover' ? (
        <View style={styles.discoverScreen}>
          {currentProfile ? (
            <ProfileCard
              key={currentProfile.id}
              profile={currentProfile}
              currentInterests={user.interests}
              distanceUnit={settings.distanceUnit}
              theme={appTheme}
              onSwipe={handleSwipe}
              onOpenDetails={setDetailProfile}
            />
          ) : (
            <View style={styles.emptyImmersive}>
              <Text style={styles.emptyTitle}>
                {backendLoading
                  ? 'Carregando perfis...'
                  : isSupabaseMode
                    ? 'Nenhum perfil disponível agora.'
                    : 'Você viu todos os perfis fictícios por agora.'}
              </Text>
              <Text style={styles.emptyText}>
                {backendError ??
                  (isSupabaseMode
                    ? 'Ajuste os filtros ou volte mais tarde. Perfis reais só aparecem após verificação adulta.'
                    : 'Ajuste os filtros ou mude a localização no Premium.')}
              </Text>
              {backendLoading ? <ActivityIndicator color={appTheme.colors.primary} /> : null}
              <Pressable
                style={styles.primaryButton}
                onPress={() => {
                  if (isSupabaseMode && authUser) {
                    void loadSupabaseData(
                      {
                        source: 'supabase',
                        user: authUser,
                        session: null,
                        needsEmailConfirmation: false,
                        needsPhoneConfirmation: false,
                      },
                      undefined,
                      true,
                    );
                  } else {
                    setSwipes([]);
                  }
                }}
              >
                <Text style={styles.primaryButtonText}>
                  {isSupabaseMode ? 'Atualizar perfis' : 'Reiniciar deck de teste'}
                </Text>
              </Pressable>
            </View>
          )}

          <View style={styles.discoverTopBar}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Abrir filtros"
              style={styles.filterButton}
              onPress={() => setFiltersVisible((visible) => !visible)}
            >
              <Text style={styles.filterButtonText}>☷</Text>
            </Pressable>

            <View style={styles.modeTabs}>
              {([
                ['for-you', 'Pra você'],
                ['group', 'Rolês em grupo'],
                ['double', 'Encontro duplo'],
              ] as Array<[DiscoverMode, string]>).map(([mode, label]) => (
                <Pressable
                  key={mode}
                  accessibilityRole="button"
                  accessibilityState={{ selected: discoverMode === mode }}
                  style={[styles.modeTab, discoverMode === mode && styles.modeTabActive]}
                  onPress={() => selectDiscoverMode(mode)}
                >
                  <Text style={[styles.modeTabText, discoverMode === mode && styles.modeTabTextActive]}>{label}</Text>
                </Pressable>
              ))}
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Abrir Premium"
              style={styles.sparkButton}
              onPress={() => openPremium()}
            >
              <Text style={styles.sparkButtonText}>✦</Text>
            </Pressable>
          </View>

          {exploreCategoryId && (
            <View style={styles.activeCategoryBar}>
              <Text style={styles.activeCategoryText}>
                Explorar: {exploreCategoryById(exploreCategoryId)?.label ?? 'Categoria'}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Limpar categoria do Explorar"
                onPress={() => setExploreCategoryId(null)}
              >
                <Text style={styles.activeCategoryClear}>Limpar</Text>
              </Pressable>
            </View>
          )}

          {filtersVisible && <View style={styles.filterOverlay}>{filterPanel}</View>}

          {currentProfile && (
            <View style={styles.immersiveActions}>
              <Pressable accessibilityRole="button" accessibilityLabel="Desfazer" style={[styles.roundAction, styles.roundActionSmall]} onPress={undoLastSwipe}>
                <Text style={[styles.roundActionText, styles.undoText]}>↶</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Passar" style={[styles.roundAction, styles.roundActionLarge]} onPress={() => handleSwipe('pass')}>
                <Text style={[styles.roundActionText, styles.passText]}>×</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Super Curtir" style={[styles.roundAction, styles.roundActionSmall]} onPress={() => handleSwipe('super')}>
                <Text style={[styles.roundActionText, styles.superText]}>★</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Curtir" style={[styles.roundAction, styles.roundActionLarge]} onPress={() => handleSwipe('like')}>
                <Text style={[styles.roundActionText, styles.likeText]}>♥</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Impulsionar com Plus" style={[styles.roundAction, styles.roundActionSmall]} onPress={() => openPremium('plus')}>
                <Text style={[styles.roundActionText, styles.messageText]}>ϟ</Text>
              </Pressable>
            </View>
          )}
        </View>
      ) : tab === 'explore' ? (
        <ExploreScreen
          profiles={baseDeck}
          currentInterests={user.interests}
          selectedCategoryId={exploreCategoryId}
          distanceUnit={settings.distanceUnit}
          locationStatus={locationStatus}
          premium={premium}
          likesLeft={likesLeft}
          theme={darkTheme}
          onSelectCategory={setExploreCategoryId}
          onOpenDiscovery={(categoryId) => {
            setExploreCategoryId(categoryId);
            setTab('discover');
          }}
          onOpenProfile={setDetailProfile}
          onOpenPremium={() => openPremium()}
          onOpenSettings={() => setTab('settings')}
        />
      ) : tab === 'settings' ? (
        <SettingsScreen
          settings={settings}
          preferences={preferences}
          premium={premium}
          likesLeft={likesLeft}
          locationLabel={`${user.location.city}${user.location.state ? `, ${user.location.state}` : ''}, ${user.location.country}`}
          locationStatus={locationStatus}
          onBack={() => setTab('profile')}
          onChangeSettings={setSettings}
          onChangePreferences={setPreferences}
          onOpenPremium={openPremium}
          onUseCurrentLocation={() => void useCurrentLocation()}
          onApplyWorldLocation={applyWorldLocation}
          onOpenSafety={() => setTab('safety')}
          onSignOut={signOut}
          onDeleteAccount={deleteAccount}
          accountEmailLabel={authUser?.email ? maskEmail(authUser.email) : 'Não informado'}
          accountPhoneLabel={authUser?.phone ? maskPhone(authUser.phone) : 'Não informado'}
          theme={appTheme}
        />
      ) : (
        <>
          {tab === 'safety' && (<View style={styles.header}>
            <Text style={styles.headerLogo}>♥ Vínculo</Text>
            <View style={styles.headerActions}>
              <Pressable style={styles.premiumPill} onPress={() => openPremium()}>
                <Text style={styles.premiumPillText}>{premium ? 'Premium ativo' : `♥ ${likesLeft}/30 · Premium`}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Abrir configurações"
                style={styles.settingsButton}
                onPress={() => setTab('settings')}
              >
                <Text style={styles.settingsButtonText}>⚙</Text>
              </Pressable>
            </View>
          </View>)}

          <ScrollView contentContainerStyle={styles.content}>

            {tab === 'likes' && (
              <>
                <View style={styles.titleRow}>
                  <Text style={styles.bigTitle}>Curtidas</Text>
                  <View style={styles.countPill}><Text style={styles.countPillText}>{likedMeCount}</Text></View>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterChips}>
                  {([['type','Seu tipo'],['recent','Mais recentes'],['distance','Distância'],['online','Online recentemente']] as const).map(([key,label]) => (
                    <Pressable key={key} style={[styles.filterChip, likesFilter===key && styles.filterChipActive]} onPress={()=>setLikesFilter(key)}>
                      <Text style={[styles.filterChipText, likesFilter===key && styles.filterChipTextActive]}>{label}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
                {!premium ? (
                  <>
                    <View style={styles.likesGrid}>
                      {(likedMeProfiles.length ? likedMeProfiles.slice(0,4) : [0,1,2,3]).map((item:any,index:number)=>(
                        <Pressable key={item?.id ?? index} style={[styles.blurredCard,{backgroundColor:item?.gradient?.[index%2] ?? ['#7c8aa5','#b7c9d6','#5b7fa6','#d8a7b1'][index]}]} onPress={()=>openPremium('plus')}>
                          <View style={styles.blurVeil} />
                          <Text style={styles.blurredAge}>{item?.age ?? [33,30,29,31][index]}</Text>
                          <Text style={styles.onlineText}>● Online recentemente</Text>
                        </Pressable>
                      ))}
                    </View>
                    <Pressable style={styles.whiteCta} onPress={()=>openPremium('plus')}><Text style={styles.whiteCtaText}>Conferir todas as curtidas</Text></Pressable>
                    <Text style={styles.muted}>No grátis as curtidas ficam borradas. Com Vínculo Plus você vê quem curtiu você antes do match.</Text>
                  </>
                ) : whoLiked.length ? (
                  <View style={styles.likesGrid}>
                    {whoLiked.map((profile)=>(
                      <Pressable key={profile.id} style={[styles.blurredCard,{backgroundColor:profile.gradient[0]}]} onPress={()=>setDetailProfile(profile)}>
                        {profile.photoUrls?.[0] ? <Image source={{uri:profile.photoUrls[0]}} style={styles.cardPhoto} /> : <Text style={styles.cardInitials}>{initials(profile.name)}</Text>}
                        <Text style={styles.blurredAge}>{profile.name}, {profile.age}</Text>
                        <Text style={styles.onlineText}>{profile.location.city} · curtiu você</Text>
                      </Pressable>
                    ))}
                  </View>
                ) : <Text style={styles.muted}>Ninguém novo curtiu você ainda.</Text>}
              </>
            )}

            {tab === 'chat' && (
              <>
                <View style={styles.titleRow}>
                  <Text style={styles.bigTitle}>Chat</Text>
                  <View style={styles.row}>
                    <Pressable style={styles.iconCircle} onPress={()=>setTab('safety')}><Text style={styles.iconCircleText}>♡</Text></Pressable>
                    <Pressable style={styles.iconCircle} onPress={()=>openPremium('plus')}><Text style={styles.iconCircleText}>✦</Text></Pressable>
                  </View>
                </View>
                <TextInput style={styles.searchInput} placeholder={`Buscar ${matches.length} matches`} placeholderTextColor={appTheme.colors.muted} value={chatSearch} onChangeText={setChatSearch} />
                <Text style={styles.sectionTitle}>Iniciar chat</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.startChatRow}>
                  <Pressable style={styles.startChatItem} onPress={()=>setTab('likes')}>
                    <View style={[styles.startChatCard,styles.startChatBlur]}><View style={styles.blurVeil} /></View>
                    <Text style={styles.startChatName}>{likedMeCount} curtidas</Text>
                  </Pressable>
                  {matches.map((match)=>{
                    const profile=matchProfiles[match.profileId] ?? mockProfiles.find((item)=>item.id===match.profileId);
                    if(!profile) return null;
                    return (
                      <Pressable key={match.id} style={styles.startChatItem} onPress={()=>setActiveMatchId(match.id)}>
                        <View style={[styles.startChatCard,{backgroundColor:profile.gradient[0]}]}>
                          {profile.photoUrls?.[0] ? <Image source={{uri:profile.photoUrls[0]}} style={styles.cardPhoto} /> : <Text style={styles.cardInitials}>{initials(profile.name)}</Text>}
                          {match.unread>0 && <View style={styles.redDot} />}
                        </View>
                        <Text style={styles.startChatName} numberOfLines={1}>{profile.name}</Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
                <Text style={styles.sectionTitle}>Mensagens</Text>
                {matches.length===0 ? <Text style={styles.muted}>{isSupabaseMode ? 'Quando houver match mútuo, a conversa aparece aqui.' : 'Curta um perfil que também curtiu você para criar um match simulado.'}</Text> :
                  matches.filter((match)=>{
                    const profile=matchProfiles[match.profileId] ?? mockProfiles.find((item)=>item.id===match.profileId);
                    return !chatSearch.trim() || profile?.name.toLowerCase().includes(chatSearch.trim().toLowerCase());
                  }).map((match)=>{
                    const profile=matchProfiles[match.profileId] ?? mockProfiles.find((item)=>item.id===match.profileId);
                    if(!profile) return null;
                    const last=[...messages].reverse().find((message)=>message.matchId===match.id);
                    return (
                      <Pressable key={match.id} style={styles.messageRow} onPress={()=>setActiveMatchId(match.id)}>
                        <View style={[styles.miniAvatar,{backgroundColor:profile.gradient[0]}]}>
                          {profile.photoUrls?.[0] ? <Image source={{uri:profile.photoUrls[0]}} style={styles.avatarPhoto} /> : <Text style={styles.miniInitials}>{initials(profile.name)}</Text>}
                        </View>
                        <View style={styles.flex}>
                          <Text style={styles.matchName}>{profile.name}</Text>
                          <Text style={styles.muted} numberOfLines={1}>{last?.text ?? 'Novo match'}</Text>
                        </View>
                        {last?.sender==='them' && <View style={styles.turnPill}><Text style={styles.turnText}>Sua vez</Text></View>}
                        {match.unread>0 && <View style={styles.badge}><Text style={styles.badgeText}>{match.unread}</Text></View>}
                      </Pressable>
                    );
                  })}
                {activeMatchId && (
                  <View style={styles.chat}>
                    <Text style={styles.sectionTitle}>Conversa privada</Text>
                    {messages.filter((message)=>message.matchId===activeMatchId).map((message)=>(
                      <View key={message.id} style={[styles.bubble,message.sender==='me'?styles.me:styles.them]}>
                        <Text style={message.sender==='me'?styles.meText:styles.themText}>{message.text}</Text>
                      </View>
                    ))}
                    <View style={styles.row}>
                      <TextInput style={[styles.input,styles.flex]} placeholder="Escreva com respeito..." placeholderTextColor={appTheme.colors.muted} value={draft} onChangeText={setDraft} onSubmitEditing={sendMessage} />
                      <Pressable style={styles.smallButton} onPress={sendMessage}><Text style={styles.smallButtonText}>Enviar</Text></Pressable>
                    </View>
                  </View>
                )}
              </>
            )}

            {tab === 'profile' && (
              <>
                <View style={styles.profileTop}>
                  <View style={styles.profileThumbStack}>
                    {(profilePhotos.length ? profilePhotos.slice(0,2) : [undefined]).map((uri,index)=> uri ? (
                      <Image key={`${uri}-${index}`} source={{uri}} style={[styles.profileThumb,index===1 && styles.profileThumbBack]} />
                    ) : (
                      <View key={index} style={[styles.profileThumb,styles.profileThumbFallback,index===1 && styles.profileThumbBack]}><Text style={styles.miniInitials}>{initials(user.name)}</Text></View>
                    ))}
                  </View>
                  <View style={styles.flex}>
                    <Text style={styles.profileName}>{user.name}{user.adultVerified ? '  ✓' : ''}</Text>
                    <Text style={styles.muted}>Pré-visualização de perfil</Text>
                  </View>
                  <Pressable style={styles.iconCircle} onPress={()=>openPremium('plus')}><Text style={styles.iconCircleText}>✦</Text></Pressable>
                  <Pressable style={styles.iconCircle} onPress={()=>setTab('settings')}><Text style={styles.iconCircleText}>⚙</Text></Pressable>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterChips}>
                  {[`⌂ ${user.location.city}`, user.occupation ? `▤ ${user.occupation}` : '▤ Adicionar ocupação', '✦ Mais informações', '♡ Estilo de vida', ...(user.interests.slice(0,3))].map((chip)=>(
                    <View key={chip} style={styles.profileChip}><Text style={styles.profileChipText}>{chip}</Text></View>
                  ))}
                </ScrollView>
                <Text style={styles.bigSection}>Minhas fotos</Text>
                <View style={styles.photosCard}>
                  <Text style={styles.muted}>{profilePhotos.length} de 10 fotos · toque para ver · a primeira é a principal</Text>
                  <View style={styles.photosGrid}>
                    {profilePhotos.map((uri,index)=>(
                      <Pressable key={`${uri}-${index}`} style={styles.gallerySlot} onPress={()=>setPhotoViewerIndex(index)}>
                        <Image source={{uri}} style={styles.galleryPhoto} />
                        {index===0 && <View style={styles.primaryBadge}><Text style={styles.primaryBadgeText}>Principal</Text></View>}
                        <View style={styles.photoNumber}><Text style={styles.photoNumberText}>{index+1}</Text></View>
                      </Pressable>
                    ))}
                    {Array.from({length: MAX_PROFILE_PHOTOS-profilePhotos.length}).map((_,index)=>(
                      <Pressable key={`empty-${index}`} style={[styles.gallerySlot,styles.galleryEmpty]} onPress={()=>void addProfilePhotosFromGallery()}><Text style={styles.stripPlus}>＋</Text></Pressable>
                    ))}
                  </View>
                  <View style={styles.row}>
                    <Text style={[styles.muted,styles.flex]}>Selecione várias fotos de uma vez na galeria</Text>
                    <Pressable style={styles.whitePill} onPress={()=>void addProfilePhotosFromGallery()}><Text style={styles.whitePillText}>Adicionar</Text></Pressable>
                  </View>
                </View>
                <Text style={styles.bigSection}>Minhas perguntas</Text>
                <View style={styles.promptGrid}>
                  <View style={styles.promptCard}><Text style={styles.muted}>Sobre mim</Text><Text style={styles.promptAnswer}>{user.bio || 'Conte algo sobre você'}</Text></View>
                  <View style={styles.promptCard}><Text style={styles.muted}>Meu talento secreto é...</Text><Text style={styles.promptAnswer}>{user.prompts?.[0] || 'Fazer você rir'}</Text></View>
                </View>
                <Pressable style={styles.plusBanner} onPress={()=>openPremium('plus')}>
                  <Text style={styles.plusBannerTitle}>VÍNCULO <Text style={styles.plusBadge}>PLUS</Text></Text>
                  <Text style={styles.plusBannerText}>{premium ? 'Plus ativo · mundo todo e quem curtiu você' : 'Curtidas ilimitadas, mundo todo e quem curtiu você'}</Text>
                  <Text style={styles.plusArrow}>→</Text>
                </Pressable>
                <View style={styles.countersRow}>
                  <Text style={styles.counterText}>★ {settings.superLikes} Super Curtir</Text>
                  <Text style={styles.counterText}>ϟ {settings.boosts} Impulso</Text>
                  <Pressable onPress={()=>openPremium('plus')}><Text style={styles.counterText}>♨ Assinaturas</Text></Pressable>
                </View>
                <View style={styles.card}>
                  <Text style={styles.label}>Nome</Text>
                  <TextInput style={styles.input} value={user.name} onChangeText={(name) => setUser({ ...user, name })} />
                  <Text style={styles.label}>Idade</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    value={String(user.age)}
                    onChangeText={(value) => setUser({ ...user, age: Number(value) || 18, birthDate: undefined })}
                  />
                  <Text style={styles.label}>Bio (grátis)</Text>
                  <TextInput
                    style={[styles.input, styles.multiline]}
                    multiline
                    value={user.bio}
                    onChangeText={(bio) => setUser({ ...user, bio })}
                  />
                  <Text style={styles.label}>Interesses separados por vírgula</Text>
                  <TextInput
                    style={styles.input}
                    value={user.interests.join(', ')}
                    onChangeText={(value) =>
                      setUser({ ...user, interests: value.split(',').map((item) => item.trim()).filter(Boolean) })
                    }
                  />
                  <Text style={styles.muted}>{user.location.city}, {user.location.state}, {user.location.country}</Text>
                  <Pressable style={styles.primaryButton} onPress={() => void saveProfile()}>
                    <Text style={styles.primaryButtonText}>Salvar perfil</Text>
                  </Pressable>
                  <View style={styles.themeQuickRow}>
                    <View style={styles.flex}>
                      <Text style={styles.themeQuickTitle}>
                        {settings.darkMode ? '☾ Tema escuro' : '☀ Tema claro'}
                      </Text>
                      <Text style={styles.themeQuickText}>
                        {settings.darkMode ? 'Fundo preto e letras brancas' : 'Fundo branco e letras pretas'}
                      </Text>
                    </View>
                    <Switch
                      accessibilityLabel="Alternar tema escuro"
                      value={settings.darkMode}
                      onValueChange={(darkMode) =>
                        setSettings((previous) => ({ ...previous, darkMode }))
                      }
                      trackColor={{ false: '#d4d4d8', true: '#e11d63' }}
                      thumbColor="#ffffff"
                    />
                  </View>
                  <Pressable style={styles.secondaryButton} onPress={() => setTab('settings')}>
                    <Text style={styles.secondaryButtonText}>⚙ Configurações</Text>
                  </Pressable>
                  <Pressable style={styles.secondaryButton} onPress={() => setTab('safety')}>
                    <Text style={styles.secondaryButtonText}>Segurança e privacidade</Text>
                  </Pressable>
                </View>
              </>
            )}

            {tab === 'safety' && (
              <>
                <Text style={styles.pageTitle}>Segurança</Text>
                <View style={styles.card}>
                  <Text style={styles.sectionTitle}>Relacionamento sério também é segurança</Text>
                  <Text style={styles.paragraph}>• Apenas adultos 18+; verificação de idade antes da publicação real.</Text>
                  <Text style={styles.paragraph}>• Denúncia e bloqueio disponíveis em cada perfil.</Text>
                  <Text style={styles.paragraph}>• Localização aproximada, nunca endereço exato.</Text>
                  <Text style={styles.paragraph}>• Primeiro encontro em local público e avise alguém de confiança.</Text>
                  <Text style={styles.paragraph}>• Nunca envie dinheiro, códigos ou documentos para matches.</Text>
                  <Text style={styles.paragraph}>• Moderação humana, registro de incidentes e exclusão de dados conforme LGPD/GDPR.</Text>
                  <Pressable style={styles.secondaryButton} onPress={() => setTab('profile')}>
                    <Text style={styles.secondaryButtonText}>Voltar ao perfil</Text>
                  </Pressable>
                </View>
              </>
            )}
          </ScrollView>
        </>
      )}

      <Modal visible={photoViewerIndex!==null} transparent animationType="fade" onRequestClose={()=>setPhotoViewerIndex(null)}>
        <View style={styles.photoViewerBackdrop}>
          {photoViewerIndex!==null && profilePhotos[photoViewerIndex] && (<>
            <Image source={{uri:profilePhotos[photoViewerIndex]}} style={styles.photoViewerImage} resizeMode="contain" />
            <Text style={styles.photoViewerTitle}>Foto {photoViewerIndex+1} de {profilePhotos.length}{photoViewerIndex===0?' · Principal':''}</Text>
            <View style={styles.photoViewerActions}>
              <Pressable style={styles.photoAction} onPress={()=>setPhotoViewerIndex(Math.max(0,photoViewerIndex-1))}><Text style={styles.photoActionText}>‹ Anterior</Text></Pressable>
              <Pressable style={styles.photoAction} onPress={()=>setPhotoViewerIndex(Math.min(profilePhotos.length-1,photoViewerIndex+1))}><Text style={styles.photoActionText}>Próxima ›</Text></Pressable>
            </View>
            <View style={styles.photoViewerActions}>
              <Pressable style={styles.photoAction} onPress={()=>void updateGallery(moveProfilePhoto(profilePhotos,photoViewerIndex,-1),'Ordem das fotos atualizada.')}><Text style={styles.photoActionText}>← Mover</Text></Pressable>
              <Pressable style={styles.photoAction} onPress={()=>void updateGallery(moveProfilePhoto(profilePhotos,photoViewerIndex,1),'Ordem das fotos atualizada.')}><Text style={styles.photoActionText}>Mover →</Text></Pressable>
            </View>
            <View style={styles.photoViewerActions}>
              {photoViewerIndex!==0 && <Pressable style={styles.photoActionPrimary} onPress={()=>void updateGallery(setPrimaryProfilePhoto(profilePhotos,photoViewerIndex),'Foto principal atualizada.')}><Text style={styles.photoActionText}>Tornar principal</Text></Pressable>}
              <Pressable style={styles.photoActionDanger} onPress={()=>void updateGallery(removeProfilePhoto(profilePhotos,photoViewerIndex),'Foto removida da galeria.')}><Text style={styles.photoActionText}>Remover</Text></Pressable>
              <Pressable style={styles.photoAction} onPress={()=>setPhotoViewerIndex(null)}><Text style={styles.photoActionText}>Fechar</Text></Pressable>
            </View>
          </>)}
        </View>
      </Modal>

      <View style={styles.bottomNav}>
        {bottomTabs.map((item) => {
          const active = tab === item.key || ((tab === 'safety' || tab === 'settings') && item.key === 'profile');
          return (
            <Pressable
              key={item.key}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={styles.bottomTab}
              onPress={() => setTab(item.key)}
            >
              <View>
                <Text style={[styles.bottomIcon, active && styles.bottomActive]}>{item.icon}</Text>
                {!!item.badge && (
                  <View style={styles.navBadge}><Text style={styles.navBadgeText}>{item.badge}</Text></View>
                )}
              </View>
              <Text style={[styles.bottomLabel, active && styles.bottomActive]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <ProfileDetails
        profile={detailProfile}
        currentInterests={user.interests}
        distanceUnit={settings.distanceUnit}
        theme={appTheme}
        onClose={() => setDetailProfile(null)}
        onSwipe={handleSwipe}
        onMessage={messageCurrentProfile}
        onReport={(profile) => reportOrBlock('report', profile)}
        onBlock={(profile) => reportOrBlock('block', profile)}
      />
      <PremiumModal visible={premiumVisible} selectedTier={pendingPremiumTier} theme={appTheme} onClose={() => setPremiumVisible(false)} onSubscribe={subscribe} />
      <MatchModal
        profile={matchProfile}
        theme={appTheme}
        onClose={() => setMatchProfile(null)}
        onChat={() => {
          if (matchProfile) setActiveMatchId(lastMatchId ?? matches.find((match) => match.profileId === matchProfile.id)?.id ?? null);
          setMatchProfile(null);
          setTab('chat');
        }}
      />
    </SafeAreaView>
  );
}

function createStyles(theme: AppTheme) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  auth: { flex: 1, backgroundColor: theme.colors.background, padding: 24, justifyContent: 'center' },
  logo: { color: theme.colors.primary, fontSize: 42, fontWeight: '900' },
  authTitle: { color: theme.colors.text, fontSize: 32, fontWeight: '800', lineHeight: 39, marginTop: 18 },
  authText: { color: theme.colors.muted, fontSize: 16, lineHeight: 23, marginTop: 12 },
  authCard: { backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border, borderRadius: 28, padding: 20, marginTop: 28 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 18, paddingVertical: 12, backgroundColor: theme.colors.surface,
    borderBottomWidth: 1, borderBottomColor: theme.colors.border,
  },
  headerLogo: { fontSize: 25, fontWeight: '900', color: theme.colors.primary },
  premiumPill: { backgroundColor: theme.colors.surfaceMuted, borderWidth: 1, borderColor: theme.colors.border, borderRadius: 999, paddingHorizontal: 13, paddingVertical: 8 },
  premiumPillText: { color: theme.colors.primaryDark, fontWeight: '800' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  settingsButton: {
    width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
    backgroundColor: theme.colors.surfaceMuted,
  },
  settingsButtonText: { color: theme.colors.text, fontSize: 22, fontWeight: '900' },
  content: { padding: 18, paddingBottom: 118, gap: 16, backgroundColor: theme.colors.background, flexGrow: 1 },
  locationCard: { backgroundColor: theme.colors.surface, borderRadius: 24, padding: 16, gap: 10 },
  filters: { backgroundColor: theme.colors.surface, borderRadius: 24, padding: 16, gap: 10 },
  card: { backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border, borderRadius: 24, padding: 18, gap: 10 },
  sectionTitle: { fontSize: 19, fontWeight: '800', color: theme.colors.text },
  pageTitle: { fontSize: 30, fontWeight: '900', color: theme.colors.text },
  muted: { color: theme.colors.muted, lineHeight: 20 },
  paragraph: { color: theme.colors.text, lineHeight: 22 },
  label: { fontWeight: '700', color: theme.colors.text, marginTop: 8 },
  input: {
    borderWidth: 1, borderColor: theme.colors.border, borderRadius: 14,
    paddingHorizontal: 13, paddingVertical: 11, backgroundColor: theme.colors.inputBackground,
    color: theme.colors.text,
  },
  multiline: { minHeight: 92, textAlignVertical: 'top' },
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: 9, alignItems: 'center', flexWrap: 'wrap' },
  rowCenter: { flexDirection: 'row', justifyContent: 'center', gap: 24 },
  smallButton: { backgroundColor: theme.colors.primary, borderRadius: 999, paddingHorizontal: 15, paddingVertical: 10 },
  smallButtonText: { color: theme.colors.white, fontWeight: '800' },
  smallButtonLight: { backgroundColor: theme.colors.surfaceMuted, borderRadius: 999, paddingHorizontal: 15, paddingVertical: 10 },
  smallButtonLightText: { color: theme.colors.text, fontWeight: '800' },
  chipButton: { backgroundColor: theme.colors.surfaceMuted, borderRadius: 999, paddingHorizontal: 13, paddingVertical: 9 },
  primaryButton: { backgroundColor: theme.colors.primary, borderRadius: 999, padding: 15, alignItems: 'center', marginTop: 12 },
  primaryButtonText: { color: theme.colors.white, fontWeight: '900' },
  actions: { flexDirection: 'row', justifyContent: 'center', gap: 22, marginTop: 18 },
  action: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center', elevation: 4 },
  pass: { backgroundColor: theme.colors.surface },
  super: { backgroundColor: theme.colors.gold, width: 58, height: 58, borderRadius: 29, marginTop: 5 },
  like: { backgroundColor: theme.colors.primary },
  actionText: { fontSize: 30, fontWeight: '900', color: theme.colors.text },
  link: { color: theme.colors.primaryDark, fontWeight: '700', padding: 8 },
  empty: { backgroundColor: theme.colors.surface, borderRadius: 24, padding: 22, gap: 10 },
  matchRow: {
    backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border, borderRadius: 20, padding: 14,
    flexDirection: 'row', gap: 13, alignItems: 'center',
  },
  miniAvatar: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  miniInitials: { color: theme.colors.white, fontWeight: '900', fontSize: 20 },
  matchName: { fontSize: 18, fontWeight: '800', color: theme.colors.text },
  chat: { backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border, borderRadius: 24, padding: 16, gap: 10 },
  bubble: { maxWidth: '82%', borderRadius: 18, paddingHorizontal: 13, paddingVertical: 10 },
  me: { alignSelf: 'flex-end', backgroundColor: theme.colors.primary },
  them: { alignSelf: 'flex-start', backgroundColor: theme.colors.surfaceMuted },
  meText: { color: theme.colors.white },
  themText: { color: theme.colors.text },
  tabs: {
    position: 'absolute', left: 14, right: 14, bottom: 14,
    backgroundColor: theme.colors.surface, borderRadius: 999, padding: 8,
    flexDirection: 'row', justifyContent: 'space-around', elevation: 8,
    shadowColor: '#000', shadowOpacity: 0.14, shadowRadius: 14, shadowOffset: { width: 0, height: 6 },
  },
  tab: { paddingHorizontal: 10, paddingVertical: 9 },
  tabText: { color: theme.colors.muted, fontWeight: '700' },
  tabActive: { color: theme.colors.primary },

  discoverScreen: { flex: 1, paddingHorizontal: 0, paddingTop: 0, paddingBottom: 82, backgroundColor: theme.colors.background },
  discoverTopBar: {
    position: 'absolute', top: 18, left: 18, right: 18, zIndex: 20,
    flexDirection: 'row', alignItems: 'center', gap: 10,
  },
  filterButton: {
    width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(15,23,42,0.38)',
  },
  filterButtonText: { color: theme.colors.white, fontSize: 25, fontWeight: '900' },
  modeTabs: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: 'rgba(15,23,42,0.28)', borderRadius: 999, padding: 4,
  },
  modeTab: { flex: 1, borderRadius: 999, paddingVertical: 11, paddingHorizontal: 6, alignItems: 'center' },
  modeTabActive: { backgroundColor: 'rgba(15,23,42,0.78)' },
  modeTabText: { color: 'rgba(255,255,255,0.82)', fontWeight: '800', fontSize: 14 },
  modeTabTextActive: { color: theme.colors.white },
  sparkButton: {
    width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(225,29,99,0.9)',
  },
  sparkButtonText: { color: theme.colors.white, fontSize: 24, fontWeight: '900' },
  filterOverlay: { position: 'absolute', top: 76, left: 16, right: 16, bottom: 176, zIndex: 30 },
  filterPanel: {
    backgroundColor: theme.colors.surface, borderRadius: 26,
    shadowColor: '#000', shadowOpacity: 0.24, shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 }, elevation: 10,
  },
  filterPanelContent: { padding: 16, gap: 11 },
  filterHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  closeButton: {
    width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center',
    backgroundColor: theme.colors.surfaceMuted,
  },
  closeButtonText: { fontSize: 25, lineHeight: 28, color: theme.colors.text, fontWeight: '700' },
  immersiveActions: {
    position: 'absolute', left: 22, right: 22, bottom: 98, zIndex: 20,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  roundAction: {
    borderRadius: 999, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(15,23,42,0.88)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)',
    shadowColor: '#000', shadowOpacity: 0.28, shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 }, elevation: 7,
  },
  roundActionSmall: { width: 56, height: 56 },
  roundActionLarge: { width: 72, height: 72 },
  roundActionText: { fontWeight: '900' },
  undoText: { color: '#f59e0b', fontSize: 31 },
  passText: { color: theme.colors.white, fontSize: 43, lineHeight: 46 },
  superText: { color: '#38bdf8', fontSize: 29 },
  likeText: { color: '#fb2c55', fontSize: 35 },
  messageText: { color: '#a78bfa', fontSize: 25, transform: [{ rotate: '-8deg' }] },
  emptyImmersive: {
    flex: 1, borderRadius: 30, padding: 28, justifyContent: 'center',
    backgroundColor: '#172554',
  },
  emptyTitle: { color: theme.colors.white, fontSize: 30, lineHeight: 36, fontWeight: '900' },
  emptyText: { color: 'rgba(255,255,255,0.82)', fontSize: 16, lineHeight: 23, marginTop: 12 },
  bottomNav: {
    position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 40,
    minHeight: 82, paddingHorizontal: 8, paddingTop: 9, paddingBottom: 12,
    backgroundColor: theme.colors.navBackground, borderTopWidth: 1, borderTopColor: theme.colors.border,
    flexDirection: 'row', justifyContent: 'space-around',
  },
  bottomTab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  bottomIcon: { color: theme.colors.navMuted, fontSize: 25, lineHeight: 29, fontWeight: '900', textAlign: 'center' },
  bottomLabel: { color: theme.colors.navMuted, fontSize: 12, fontWeight: '800' },
  bottomActive: { color: theme.colors.navActive },
  navBadge: {
    position: 'absolute', right: -13, top: -5, minWidth: 19, height: 19, borderRadius: 10,
    paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fb2c55',
  },
  navBadgeText: { color: theme.colors.white, fontSize: 11, fontWeight: '900' },
  badge: {
    minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 7,
    alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.primary,
  },
  badgeText: { color: theme.colors.white, fontWeight: '900', fontSize: 12 },
  exploreRow: {
    flexDirection: 'row', alignItems: 'center', gap: 13, paddingVertical: 10,
    borderTopWidth: 1, borderTopColor: theme.colors.border,
  },
  exploreArrow: { color: theme.colors.muted, fontSize: 30, fontWeight: '700' },
  viewProfileButton: {
    backgroundColor: theme.colors.surfaceMuted, borderRadius: 999,
    paddingHorizontal: 12, paddingVertical: 8,
  },
  viewProfileText: { color: theme.colors.primaryDark, fontWeight: '900', fontSize: 12 },
  profilePhoto:{width:'100%',height:320,borderRadius:24,marginVertical:12},
  profileSummary: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 6 },
  profileAvatar: { backgroundColor: theme.colors.primary, width: 64, height: 64, borderRadius: 32 },
  secondaryButton: {
    borderWidth: 1, borderColor: theme.colors.border, borderRadius: 999,
    padding: 14, alignItems: 'center', marginTop: 10, backgroundColor: theme.colors.surface,
  },
  secondaryButtonText: { color: theme.colors.text, fontWeight: '800' },
  small: { color: theme.colors.muted, fontSize: 12, marginTop: 10 },
  themeQuickRow: {
    marginTop: 12, borderWidth: 1, borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceMuted, borderRadius: 18,
    paddingHorizontal: 15, paddingVertical: 12,
    flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  themeQuickTitle: { color: theme.colors.text, fontWeight: '900', fontSize: 16 },
  themeQuickText: { color: theme.colors.muted, marginTop: 2 },
  activeCategoryBar: {
    position: 'absolute', left: 18, right: 18, bottom: 190, zIndex: 25,
    backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border,
    borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12,
  },
  activeCategoryText: { color: theme.colors.text, fontWeight: '800', flex: 1 },
  activeCategoryClear: { color: theme.colors.primary, fontWeight: '900' },
  titleRow:{flexDirection:'row',alignItems:'center',gap:12,justifyContent:'space-between'},
  bigTitle:{color:theme.colors.text,fontSize:42,lineHeight:48,fontWeight:'900'},
  countPill:{backgroundColor:theme.colors.surfaceMuted,borderRadius:999,minWidth:38,height:38,alignItems:'center',justifyContent:'center',paddingHorizontal:10},
  countPillText:{color:theme.colors.text,fontWeight:'900',fontSize:17},
  filterChips:{gap:10,paddingVertical:4,paddingRight:18},
  filterChip:{backgroundColor:theme.colors.surfaceMuted,borderRadius:999,paddingHorizontal:18,paddingVertical:12},
  filterChipActive:{backgroundColor:theme.colors.text},
  filterChipText:{color:theme.colors.text,fontWeight:'800',fontSize:16},
  filterChipTextActive:{color:theme.colors.background},
  likesGrid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',rowGap:14},
  blurredCard:{width:'48.5%',height:330,borderRadius:24,overflow:'hidden',justifyContent:'flex-end',padding:16},
  blurVeil:{position:'absolute',left:0,right:0,top:0,bottom:0,backgroundColor:'rgba(255,255,255,0.42)'},
  blurredAge:{color:'#fff',fontSize:30,fontWeight:'900',textShadowColor:'rgba(0,0,0,0.55)',textShadowOffset:{width:0,height:1},textShadowRadius:5},
  onlineText:{color:'#fff',fontWeight:'800',marginTop:6,textShadowColor:'rgba(0,0,0,0.55)',textShadowOffset:{width:0,height:1},textShadowRadius:5},
  cardPhoto:{position:'absolute',left:0,right:0,top:0,bottom:0,width:'100%',height:'100%'},
  cardInitials:{color:'#fff',fontSize:64,fontWeight:'900',textAlign:'center',marginBottom:90},
  whiteCta:{backgroundColor:'#fff',borderRadius:999,padding:18,alignItems:'center'},
  whiteCtaText:{color:'#000',fontSize:18,fontWeight:'900'},
  iconCircle:{width:52,height:52,borderRadius:26,alignItems:'center',justifyContent:'center',backgroundColor:theme.colors.surfaceMuted,borderWidth:1,borderColor:theme.colors.border},
  iconCircleText:{color:theme.colors.text,fontSize:24,fontWeight:'900'},
  searchInput:{backgroundColor:theme.colors.surfaceMuted,borderRadius:999,paddingHorizontal:20,paddingVertical:16,color:theme.colors.text,fontSize:17},
  startChatRow:{gap:14,paddingRight:18},
  startChatItem:{width:118,gap:8},
  startChatCard:{width:118,height:158,borderRadius:22,overflow:'hidden',alignItems:'center',justifyContent:'center'},
  startChatBlur:{backgroundColor:'#9db4c6',borderWidth:3,borderColor:'#fbbf24'},
  startChatName:{color:theme.colors.text,fontWeight:'900',fontSize:16},
  redDot:{position:'absolute',right:10,top:10,width:18,height:18,borderRadius:9,backgroundColor:'#fb2c55'},
  messageRow:{flexDirection:'row',alignItems:'center',gap:14,paddingVertical:14,borderBottomWidth:1,borderBottomColor:theme.colors.border},
  avatarPhoto:{width:56,height:56,borderRadius:28},
  turnPill:{backgroundColor:'#fff',borderRadius:999,paddingHorizontal:13,paddingVertical:7},
  turnText:{color:'#000',fontWeight:'900'},
  profileTop:{flexDirection:'row',alignItems:'center',gap:12},
  profileThumbStack:{width:86,height:76},
  profileThumb:{position:'absolute',left:0,top:0,width:64,height:76,borderRadius:14,transform:[{rotate:'-4deg'}]},
  profileThumbBack:{left:22,transform:[{rotate:'5deg'}]},
  profileThumbFallback:{backgroundColor:theme.colors.primary,alignItems:'center',justifyContent:'center'},
  profileName:{color:theme.colors.text,fontSize:30,fontWeight:'900'},
  profileChip:{backgroundColor:theme.colors.surfaceMuted,borderRadius:999,paddingHorizontal:16,paddingVertical:11},
  profileChipText:{color:theme.colors.text,fontWeight:'800'},
  bigSection:{color:theme.colors.text,fontSize:30,fontWeight:'900',marginTop:8},
  photosCard:{backgroundColor:theme.colors.surface,borderWidth:1,borderColor:theme.colors.border,borderRadius:26,padding:14,gap:14},
  photosStrip:{gap:4},
  stripPhoto:{width:92,height:128,borderRadius:14},
  stripPhotoEmpty:{width:92,height:128,borderRadius:14,backgroundColor:theme.colors.surfaceMuted,alignItems:'center',justifyContent:'center'},
  stripPlus:{color:theme.colors.muted,fontSize:34,fontWeight:'900'},
  photosGrid:{flexDirection:'row',flexWrap:'wrap',gap:8},
  gallerySlot:{width:'18%',aspectRatio:0.72,borderRadius:14,overflow:'hidden',position:'relative'},
  galleryPhoto:{width:'100%',height:'100%'},
  galleryEmpty:{backgroundColor:theme.colors.surfaceMuted,alignItems:'center',justifyContent:'center'},
  primaryBadge:{position:'absolute',left:4,bottom:4,backgroundColor:'#e11d63',borderRadius:999,paddingHorizontal:6,paddingVertical:3},
  primaryBadgeText:{color:'#fff',fontSize:10,fontWeight:'900'},
  photoNumber:{position:'absolute',right:4,top:4,backgroundColor:'rgba(0,0,0,0.65)',borderRadius:999,minWidth:22,height:22,alignItems:'center',justifyContent:'center'},
  photoNumberText:{color:'#fff',fontSize:11,fontWeight:'900'},
  photoViewerBackdrop:{flex:1,backgroundColor:'rgba(0,0,0,0.94)',padding:18,gap:12,justifyContent:'center'},
  photoViewerImage:{width:'100%',height:'62%',borderRadius:22},
  photoViewerTitle:{color:'#fff',fontSize:18,fontWeight:'900',textAlign:'center'},
  photoViewerActions:{flexDirection:'row',flexWrap:'wrap',gap:8,justifyContent:'center'},
  photoAction:{backgroundColor:'#27272a',borderRadius:999,paddingHorizontal:16,paddingVertical:11},
  photoActionPrimary:{backgroundColor:'#e11d63',borderRadius:999,paddingHorizontal:16,paddingVertical:11},
  photoActionDanger:{backgroundColor:'#7f1d1d',borderRadius:999,paddingHorizontal:16,paddingVertical:11},
  photoActionText:{color:'#fff',fontWeight:'900'},
  whitePill:{backgroundColor:'#fff',borderRadius:999,paddingHorizontal:24,paddingVertical:12},
  whitePillText:{color:'#000',fontWeight:'900',fontSize:16},
  promptGrid:{flexDirection:'row',gap:12},
  promptCard:{flex:1,minHeight:190,backgroundColor:theme.colors.surface,borderWidth:1,borderColor:theme.colors.border,borderRadius:26,padding:18,gap:18},
  promptAnswer:{color:theme.colors.text,fontSize:25,lineHeight:31,fontWeight:'900'},
  plusBanner:{backgroundColor:'#7f1d2d',borderRadius:34,padding:20,gap:6},
  plusBannerTitle:{color:'#fff',fontSize:28,fontWeight:'900'},
  plusBadge:{backgroundColor:'#fb2c55',fontSize:14},
  plusBannerText:{color:'#fff',fontSize:16,fontWeight:'700'},
  plusArrow:{position:'absolute',right:22,top:28,color:'#fff',fontSize:30,fontWeight:'900'},
  countersRow:{flexDirection:'row',justifyContent:'space-between',gap:10,backgroundColor:theme.colors.surface,borderWidth:1,borderColor:theme.colors.border,borderRadius:22,padding:16},
  counterText:{color:theme.colors.text,fontWeight:'900'},

  });
}
