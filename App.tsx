import * as Location from 'expo-location';
import { StatusBar } from 'expo-status-bar';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MatchModal } from './src/components/MatchModal';
import { PremiumModal } from './src/components/PremiumModal';
import { ProfileCard } from './src/components/ProfileCard';
import { ProfileDetails } from './src/components/ProfileDetails';
import { currentUserMock, mockProfiles, mockReplies, openingMessages } from './src/data/mock';
import {
  canLike,
  createMatch,
  filterProfiles,
  initials,
  isPremium,
  remainingLikes,
  shouldMatch,
} from './src/domain/logic';
import type {
  CurrentUser,
  Match,
  Message,
  PlanId,
  Preferences,
  Profile,
  ReportBlock,
  Subscription,
  Swipe,
  SwipeAction,
} from './src/domain/types';
import { getBackendMode } from './src/lib/supabase';
import { theme } from './src/theme';

type Tab = 'discover' | 'explore' | 'likes' | 'chat' | 'profile' | 'safety';
type DiscoverMode = 'for-you' | 'nearby' | 'premium';

export default function App() {
  const [authenticated, setAuthenticated] = useState(false);
  const [tab, setTab] = useState<Tab>('discover');
  const [user, setUser] = useState<CurrentUser>(currentUserMock);
  const [preferences, setPreferences] = useState<Preferences>({
    minAge: 24,
    maxAge: 40,
    maxDistanceKm: 20000,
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
  const [locationSearch, setLocationSearch] = useState('');
  const [locationStatus, setLocationStatus] = useState('Localização manual: Rio das Ostras, RJ, Brasil');
  const [discoverMode, setDiscoverMode] = useState<DiscoverMode>('for-you');
  const [filtersVisible, setFiltersVisible] = useState(false);
  const [detailProfile, setDetailProfile] = useState<Profile | null>(null);

  const seen = useMemo(() => new Set(swipes.map((swipe) => swipe.toProfileId)), [swipes]);
  const blocked = useMemo(
    () => new Set(reportsBlocks.filter((item) => item.kind === 'block').map((item) => item.profileId)),
    [reportsBlocks],
  );
  const deck = useMemo(
    () => filterProfiles(mockProfiles, preferences, seen, blocked),
    [preferences, seen, blocked],
  );
  const currentProfile = deck[0];
  const premium = isPremium(subscription);
  const likesLeft = remainingLikes(swipes, subscription);

  function handleSwipe(action: SwipeAction, profile: Profile | undefined = currentProfile) {
    if (!profile) return;
    const currentProfile = profile;
    if (action !== 'pass' && !canLike(swipes, subscription)) {
      setPremiumVisible(true);
      return;
    }

    const swipe: Swipe = {
      id: `${Date.now()}-${currentProfile.id}`,
      fromUserId: user.id,
      toProfileId: currentProfile.id,
      action,
      createdAt: new Date().toISOString(),
    };
    setSwipes((previous) => [...previous, swipe]);

    if (shouldMatch(action, currentProfile) && !matches.some((match) => match.profileId === currentProfile.id)) {
      const match = createMatch(currentProfile);
      setMatches((previous) => [match, ...previous]);
      setMessages((previous) => [...previous, ...openingMessages(match.id, currentProfile.name)]);
      setMatchProfile(currentProfile);
    }
    setDetailProfile((previous) => (previous?.id === currentProfile.id ? null : previous));
  }

  function undoLastSwipe() {
    const last = swipes[swipes.length - 1];
    if (!last) {
      Alert.alert('Nada para desfazer', 'Arraste ou use os botões para avaliar o primeiro perfil.');
      return;
    }
    setSwipes((previous) => previous.slice(0, -1));
    setMatches((previous) => previous.filter((match) => match.profileId !== last.toProfileId));
    setMessages((previous) => previous.filter((message) => message.matchId !== `match-${last.toProfileId}`));
  }

  function messageCurrentProfile(profile: Profile | undefined = currentProfile) {
    if (!profile) return;
    const currentProfile = profile;
    const existing = matches.find((match) => match.profileId === currentProfile.id);
    if (existing) {
      setDetailProfile(null);
      setActiveMatchId(existing.id);
      setTab('chat');
      return;
    }
    if (!canLike(swipes, subscription)) {
      setPremiumVisible(true);
      return;
    }
    handleSwipe('super', currentProfile);
    if (!currentProfile.likesYou) {
      Alert.alert('Mensagem após o match', 'Enviamos um Super Curtir. A conversa abre quando houver match mútuo.');
    }
  }

  function selectDiscoverMode(mode: DiscoverMode) {
    setDiscoverMode(mode);
    if (mode === 'nearby') {
      setPreferences((previous) => ({ ...previous, maxDistanceKm: 50 }));
      void useCurrentLocation();
    }
    if (mode === 'for-you') {
      setPreferences((previous) => ({ ...previous, maxDistanceKm: 20000 }));
    }
    if (mode === 'premium') {
      setFiltersVisible(true);
      if (!premium) setPremiumVisible(true);
    }
  }

  function subscribe(plan: Exclude<PlanId, 'free'>) {
    setSubscription({ plan, active: true, startedAt: new Date().toISOString(), simulated: true });
    setPremiumVisible(false);
    Alert.alert('Premium simulado ativado', 'Nenhuma cobrança real foi feita neste MVP.');
  }

  async function useCurrentLocation() {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (permission.status !== 'granted') {
      setLocationStatus('Permissão negada. Você pode continuar com a localização manual.');
      return;
    }

    const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    const places = await Location.reverseGeocodeAsync(position.coords);
    const place = places[0];
    const city = place?.city ?? place?.subregion ?? 'Sua região';
    const state = place?.region ?? '';
    const country = place?.country ?? '';
    setUser((previous) => ({ ...previous, location: { city, state, country } }));
    setLocationStatus(`Perto de ${city}${state ? `, ${state}` : ''}${country ? `, ${country}` : ''} · localização aproximada`);
  }

  function applyWorldLocation() {
    if (!premium) {
      setPremiumVisible(true);
      return;
    }
    const query = locationSearch.trim();
    if (!query) return;
    const found = mockProfiles.find((profile) =>
      [profile.location.city, profile.location.state, profile.location.country]
        .join(' ')
        .toLowerCase()
        .includes(query.toLowerCase()),
    );
    const location = found?.location ?? { city: query, state: '', country: 'Mundo' };
    setUser((previous) => ({ ...previous, location }));
    setLocationStatus(`Descoberta em ${location.city}${location.state ? `, ${location.state}` : ''}, ${location.country}`);
    Alert.alert('Localização atualizada', 'No produto real, o mapa e os perfis viriam do backend com consentimento e privacidade.');
  }

  function reportOrBlock(kind: 'report' | 'block', profile: Profile | undefined = currentProfile) {
    if (!profile) return;
    const currentProfile = profile;
    setReportsBlocks((previous) => [
      ...previous,
      {
        id: `${Date.now()}-${kind}`,
        profileId: currentProfile.id,
        kind,
        reason: kind === 'block' ? 'Bloqueio solicitado pelo usuário' : 'Denúncia simulada para moderação',
        createdAt: new Date().toISOString(),
      },
    ]);
    Alert.alert(
      kind === 'block' ? 'Perfil bloqueado' : 'Denúncia registrada',
      'Ação simulada localmente. Em produção, isso iria para moderação humana e auditoria.',
    );
    if (kind === 'block') {
      setDetailProfile((previous) => (previous?.id === currentProfile.id ? null : previous));
    }
  }

  function sendMessage() {
    if (!activeMatchId || !draft.trim()) return;
    const text = draft.trim();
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

  if (!authenticated) {
    return (
      <SafeAreaView style={styles.auth}>
        <StatusBar style="light" />
        <Text style={styles.logo}>♥ Vínculo</Text>
        <Text style={styles.authTitle}>Relacionamento sério, com intenção e respeito.</Text>
        <Text style={styles.authText}>
          MVP funcional com perfis fictícios adultos, match, chat simulado, Premium demonstrativo e
          segurança desde o desenho do produto.
          {'\n'}Modo de dados: {getBackendMode() === 'supabase' ? 'Supabase configurado' : 'mock local'}.
        </Text>
        <View style={styles.authCard}>
          <Text style={styles.label}>Nome</Text>
          <TextInput style={styles.input} value={user.name} onChangeText={(name) => setUser({ ...user, name })} />
          <Text style={styles.label}>Idade</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={String(user.age)}
            onChangeText={(value) => setUser({ ...user, age: Number(value) || 18 })}
          />
          <Text style={styles.small}>Ao continuar, você confirma que tem 18 anos ou mais.</Text>
          <Pressable style={styles.primaryButton} onPress={() => setAuthenticated(true)}>
            <Text style={styles.primaryButtonText}>Entrar no MVP</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const bottomTabs: Array<{ key: Tab; icon: string; label: string; badge?: number }> = [
    { key: 'discover', icon: '♥', label: 'Deslizar' },
    { key: 'explore', icon: '◎', label: 'Explorar' },
    { key: 'likes', icon: '♡', label: 'Curtidas', badge: matches.length },
    { key: 'chat', icon: '◌', label: 'Chat', badge: matches.reduce((total, match) => total + match.unread, 0) },
    { key: 'profile', icon: '●', label: 'Perfil' },
  ];

  const filterPanel = (
    <ScrollView style={styles.filterPanel} contentContainerStyle={styles.filterPanelContent} showsVerticalScrollIndicator={false}>
      <View style={styles.filterHeader}>
        <View style={styles.flex}>
          <Text style={styles.sectionTitle}>Filtros e localização</Text>
          <Text style={styles.muted}>{locationStatus}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Fechar filtros" style={styles.closeButton} onPress={() => setFiltersVisible(false)}>
          <Text style={styles.closeButtonText}>×</Text>
        </Pressable>
      </View>

      <View style={styles.row}>
        <Pressable style={styles.smallButton} onPress={useCurrentLocation}>
          <Text style={styles.smallButtonText}>⌖ Minha localização</Text>
        </Pressable>
        <Pressable style={styles.smallButtonLight} onPress={() => setPremiumVisible(true)}>
          <Text style={styles.smallButtonLightText}>{premium ? 'Premium ativo' : `♥ ${likesLeft}/30 · Premium`}</Text>
        </Pressable>
      </View>

      <View style={styles.row}>
        <TextInput
          style={[styles.input, styles.flex]}
          placeholder="País, estado, cidade ou local"
          value={locationSearch}
          onChangeText={setLocationSearch}
        />
        <Pressable style={styles.smallButton} onPress={applyWorldLocation}>
          <Text style={styles.smallButtonText}>{premium ? 'Aplicar' : '🔒 Aplicar'}</Text>
        </Pressable>
      </View>

      <Text style={styles.muted}>Idade {preferences.minAge}–{preferences.maxAge} · até {preferences.maxDistanceKm} km</Text>
      <View style={styles.row}>
        <Pressable style={styles.chipButton} onPress={() => selectDiscoverMode('nearby')}>
          <Text>Até 50 km</Text>
        </Pressable>
        <Pressable style={styles.chipButton} onPress={() => selectDiscoverMode('for-you')}>
          <Text>Mundo todo</Text>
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
        placeholder="Filtrar por interesse: anime, praia, tecnologia..."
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
      <StatusBar style={tab === 'discover' ? 'light' : 'dark'} />

      {tab === 'discover' ? (
        <View style={styles.discoverScreen}>
          {currentProfile ? (
            <ProfileCard
              key={currentProfile.id}
              profile={currentProfile}
              currentInterests={user.interests}
              onSwipe={handleSwipe}
              onOpenDetails={setDetailProfile}
            />
          ) : (
            <View style={styles.emptyImmersive}>
              <Text style={styles.emptyTitle}>Você viu todos os perfis fictícios por agora.</Text>
              <Text style={styles.emptyText}>Ajuste os filtros ou mude a localização no Premium.</Text>
              <Pressable style={styles.primaryButton} onPress={() => setSwipes([])}>
                <Text style={styles.primaryButtonText}>Reiniciar deck de teste</Text>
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
                ['nearby', 'Perto de mim'],
                ['premium', 'Premium'],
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
              onPress={() => setPremiumVisible(true)}
            >
              <Text style={styles.sparkButtonText}>✦</Text>
            </Pressable>
          </View>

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
              <Pressable accessibilityRole="button" accessibilityLabel="Mensagem" style={[styles.roundAction, styles.roundActionSmall]} onPress={() => messageCurrentProfile()}>
                <Text style={[styles.roundActionText, styles.messageText]}>➤</Text>
              </Pressable>
            </View>
          )}
        </View>
      ) : (
        <>
          <View style={styles.header}>
            <Text style={styles.headerLogo}>♥ Vínculo</Text>
            <Pressable style={styles.premiumPill} onPress={() => setPremiumVisible(true)}>
              <Text style={styles.premiumPillText}>{premium ? 'Premium ativo' : `♥ ${likesLeft}/30 · Premium`}</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.content}>
            {tab === 'explore' && (
              <>
                <Text style={styles.pageTitle}>Explorar</Text>
                {filterPanel}
                <View style={styles.card}>
                  <Text style={styles.sectionTitle}>Perto de você</Text>
                  <Text style={styles.muted}>{locationStatus}</Text>
                  {deck.slice(0, 4).map((profile) => (
                    <Pressable key={profile.id} style={styles.exploreRow} onPress={() => setDetailProfile(profile)}>
                      <View style={[styles.miniAvatar, { backgroundColor: profile.gradient[0] }]}>
                        <Text style={styles.miniInitials}>{initials(profile.name)}</Text>
                      </View>
                      <View style={styles.flex}>
                        <Text style={styles.matchName}>{profile.name}, {profile.age}</Text>
                        <Text style={styles.muted}>{profile.location.city} · a {profile.distanceKm} km</Text>
                      </View>
                      <Text style={styles.exploreArrow}>›</Text>
                    </Pressable>
                  ))}
                  {deck.length === 0 && <Text style={styles.muted}>Nenhum perfil fictício neste filtro.</Text>}
                </View>
              </>
            )}

            {(tab === 'likes' || tab === 'chat') && (
              <>
                <Text style={styles.pageTitle}>{tab === 'likes' ? 'Curtidas e matches' : 'Chat'}</Text>
                {matches.length === 0 ? (
                  <Text style={styles.muted}>Curta um perfil que também curtiu você para criar um match simulado.</Text>
                ) : (
                  matches.map((match) => {
                    const profile = mockProfiles.find((item) => item.id === match.profileId);
                    if (!profile) return null;
                    const last = [...messages].reverse().find((message) => message.matchId === match.id);
                    return (
                      <Pressable
                        key={match.id}
                        style={styles.matchRow}
                        onPress={() => {
                          setActiveMatchId(match.id);
                          setTab('chat');
                        }}
                      >
                        <View style={[styles.miniAvatar, { backgroundColor: profile.gradient[0] }]}>
                          <Text style={styles.miniInitials}>{initials(profile.name)}</Text>
                        </View>
                        <View style={styles.flex}>
                          <Text style={styles.matchName}>{profile.name}</Text>
                          <Text style={styles.muted}>{last?.text ?? 'Novo match'}</Text>
                        </View>
                        {match.unread > 0 && (
                          <View style={styles.badge}><Text style={styles.badgeText}>{match.unread}</Text></View>
                        )}
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Ver apresentação de ${profile.name}`}
                          style={styles.viewProfileButton}
                          onPress={() => setDetailProfile(profile)}
                        >
                          <Text style={styles.viewProfileText}>Perfil</Text>
                        </Pressable>
                      </Pressable>
                    );
                  })
                )}

                {tab === 'chat' && activeMatchId && (
                  <View style={styles.chat}>
                    <Text style={styles.sectionTitle}>Conversa privada</Text>
                    {messages
                      .filter((message) => message.matchId === activeMatchId)
                      .map((message) => (
                        <View key={message.id} style={[styles.bubble, message.sender === 'me' ? styles.me : styles.them]}>
                          <Text style={message.sender === 'me' ? styles.meText : styles.themText}>{message.text}</Text>
                        </View>
                      ))}
                    <View style={styles.row}>
                      <TextInput
                        style={[styles.input, styles.flex]}
                        placeholder="Escreva com respeito..."
                        value={draft}
                        onChangeText={setDraft}
                        onSubmitEditing={sendMessage}
                      />
                      <Pressable style={styles.smallButton} onPress={sendMessage}>
                        <Text style={styles.smallButtonText}>Enviar</Text>
                      </Pressable>
                    </View>
                  </View>
                )}
              </>
            )}

            {tab === 'profile' && (
              <>
                <Text style={styles.pageTitle}>Meu perfil</Text>
                <View style={styles.card}>
                  <View style={styles.profileSummary}>
                    <View style={[styles.miniAvatar, styles.profileAvatar]}>
                      <Text style={styles.miniInitials}>{initials(user.name)}</Text>
                    </View>
                    <View style={styles.flex}>
                      <Text style={styles.matchName}>{user.name}, {user.age}</Text>
                      <Text style={styles.muted}>{premium ? 'Premium ativo' : `${likesLeft} curtidas restantes hoje`}</Text>
                    </View>
                  </View>
                  <Text style={styles.label}>Nome</Text>
                  <TextInput style={styles.input} value={user.name} onChangeText={(name) => setUser({ ...user, name })} />
                  <Text style={styles.label}>Idade</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    value={String(user.age)}
                    onChangeText={(value) => setUser({ ...user, age: Number(value) || 18 })}
                  />
                  <Text style={styles.label}>Bio</Text>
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
                  <Pressable style={styles.primaryButton} onPress={() => Alert.alert('Perfil salvo localmente', 'No produto real, salvaria no Supabase com RLS.')}>
                    <Text style={styles.primaryButtonText}>Salvar perfil</Text>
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

      <View style={styles.bottomNav}>
        {bottomTabs.map((item) => {
          const active = tab === item.key || (tab === 'safety' && item.key === 'profile');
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
        onClose={() => setDetailProfile(null)}
        onSwipe={handleSwipe}
        onMessage={messageCurrentProfile}
        onReport={(profile) => reportOrBlock('report', profile)}
        onBlock={(profile) => reportOrBlock('block', profile)}
      />
      <PremiumModal visible={premiumVisible} onClose={() => setPremiumVisible(false)} onSubscribe={subscribe} />
      <MatchModal
        profile={matchProfile}
        onClose={() => setMatchProfile(null)}
        onChat={() => {
          if (matchProfile) setActiveMatchId(`match-${matchProfile.id}`);
          setMatchProfile(null);
          setTab('chat');
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#070b14' },
  auth: { flex: 1, backgroundColor: theme.colors.background, padding: 24, justifyContent: 'center' },
  logo: { color: theme.colors.white, fontSize: 42, fontWeight: '900' },
  authTitle: { color: theme.colors.white, fontSize: 32, fontWeight: '800', lineHeight: 39, marginTop: 18 },
  authText: { color: '#cbd5e1', fontSize: 16, lineHeight: 23, marginTop: 12 },
  authCard: { backgroundColor: theme.colors.surface, borderRadius: 28, padding: 20, marginTop: 28 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 18, paddingVertical: 12, backgroundColor: theme.colors.surface,
    borderBottomWidth: 1, borderBottomColor: theme.colors.border,
  },
  headerLogo: { fontSize: 25, fontWeight: '900', color: theme.colors.primary },
  premiumPill: { backgroundColor: '#fff1f2', borderRadius: 999, paddingHorizontal: 13, paddingVertical: 8 },
  premiumPillText: { color: theme.colors.primaryDark, fontWeight: '800' },
  content: { padding: 18, paddingBottom: 118, gap: 16, backgroundColor: '#fff7f8', flexGrow: 1 },
  locationCard: { backgroundColor: theme.colors.surface, borderRadius: 24, padding: 16, gap: 10 },
  filters: { backgroundColor: theme.colors.surface, borderRadius: 24, padding: 16, gap: 10 },
  card: { backgroundColor: theme.colors.surface, borderRadius: 24, padding: 18, gap: 10 },
  sectionTitle: { fontSize: 19, fontWeight: '800', color: theme.colors.text },
  pageTitle: { fontSize: 30, fontWeight: '900', color: theme.colors.text },
  muted: { color: theme.colors.muted, lineHeight: 20 },
  paragraph: { color: theme.colors.text, lineHeight: 22 },
  label: { fontWeight: '700', color: theme.colors.text, marginTop: 8 },
  input: {
    borderWidth: 1, borderColor: theme.colors.border, borderRadius: 14,
    paddingHorizontal: 13, paddingVertical: 11, backgroundColor: theme.colors.surface,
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
    backgroundColor: theme.colors.surface, borderRadius: 20, padding: 14,
    flexDirection: 'row', gap: 13, alignItems: 'center',
  },
  miniAvatar: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  miniInitials: { color: theme.colors.white, fontWeight: '900', fontSize: 20 },
  matchName: { fontSize: 18, fontWeight: '800', color: theme.colors.text },
  chat: { backgroundColor: theme.colors.surface, borderRadius: 24, padding: 16, gap: 10 },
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

  discoverScreen: { flex: 1, paddingHorizontal: 10, paddingTop: 8, paddingBottom: 96, backgroundColor: '#070b14' },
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
    position: 'absolute', left: 22, right: 22, bottom: 104, zIndex: 20,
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
    backgroundColor: '#070b14', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)',
    flexDirection: 'row', justifyContent: 'space-around',
  },
  bottomTab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  bottomIcon: { color: '#94a3b8', fontSize: 25, lineHeight: 29, fontWeight: '900', textAlign: 'center' },
  bottomLabel: { color: '#94a3b8', fontSize: 12, fontWeight: '800' },
  bottomActive: { color: theme.colors.white },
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
  profileSummary: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 6 },
  profileAvatar: { backgroundColor: theme.colors.primary, width: 64, height: 64, borderRadius: 32 },
  secondaryButton: {
    borderWidth: 1, borderColor: theme.colors.border, borderRadius: 999,
    padding: 14, alignItems: 'center', marginTop: 10, backgroundColor: theme.colors.surface,
  },
  secondaryButtonText: { color: theme.colors.text, fontWeight: '800' },
  small: { color: theme.colors.muted, fontSize: 12, marginTop: 10 },
});
