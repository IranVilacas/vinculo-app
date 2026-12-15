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

type Tab = 'discover' | 'matches' | 'profile' | 'safety';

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

  function handleSwipe(action: SwipeAction) {
    if (!currentProfile) return;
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

  function reportOrBlock(kind: 'report' | 'block') {
    if (!currentProfile) return;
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

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Text style={styles.headerLogo}>♥ Vínculo</Text>
        <Pressable style={styles.premiumPill} onPress={() => setPremiumVisible(true)}>
          <Text style={styles.premiumPillText}>
            {premium ? 'Premium ativo' : `♥ ${likesLeft}/30 · Premium`}
          </Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {tab === 'discover' && (
          <>
            <View style={styles.locationCard}>
              <Text style={styles.sectionTitle}>Descoberta perto de você</Text>
              <Text style={styles.muted}>{locationStatus}</Text>
              <View style={styles.row}>
                <Pressable style={styles.smallButton} onPress={useCurrentLocation}>
                  <Text style={styles.smallButtonText}>Usar minha localização</Text>
                </Pressable>
                <Pressable style={styles.smallButtonLight} onPress={() => setPremiumVisible(true)}>
                  <Text style={styles.smallButtonLightText}>{premium ? 'Mudar no mundo' : '🔒 Mudar no mundo'}</Text>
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
                  <Text style={styles.smallButtonText}>Aplicar</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.filters}>
              <Text style={styles.sectionTitle}>Filtros</Text>
              <Text style={styles.muted}>Idade {preferences.minAge}–{preferences.maxAge} · até {preferences.maxDistanceKm} km</Text>
              <View style={styles.row}>
                <Pressable style={styles.chipButton} onPress={() => setPreferences({ ...preferences, maxDistanceKm: 50 })}>
                  <Text>Até 50 km</Text>
                </Pressable>
                <Pressable style={styles.chipButton} onPress={() => setPreferences({ ...preferences, maxDistanceKm: 20000 })}>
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
            </View>

            {currentProfile ? (
              <>
                <ProfileCard profile={currentProfile} currentInterests={user.interests} onSwipe={handleSwipe} />
                <View style={styles.actions}>
                  <Pressable style={[styles.action, styles.pass]} onPress={() => handleSwipe('pass')}>
                    <Text style={styles.actionText}>✕</Text>
                  </Pressable>
                  <Pressable style={[styles.action, styles.super]} onPress={() => handleSwipe('super')}>
                    <Text style={styles.actionText}>★</Text>
                  </Pressable>
                  <Pressable style={[styles.action, styles.like]} onPress={() => handleSwipe('like')}>
                    <Text style={styles.actionText}>♥</Text>
                  </Pressable>
                </View>
                <View style={styles.rowCenter}>
                  <Pressable onPress={() => reportOrBlock('report')}><Text style={styles.link}>Denunciar</Text></Pressable>
                  <Pressable onPress={() => reportOrBlock('block')}><Text style={styles.link}>Bloquear</Text></Pressable>
                </View>
              </>
            ) : (
              <View style={styles.empty}>
                <Text style={styles.sectionTitle}>Você viu todos os perfis fictícios por agora.</Text>
                <Text style={styles.muted}>Ajuste os filtros ou mude a localização no Premium.</Text>
                <Pressable style={styles.primaryButton} onPress={() => setSwipes([])}>
                  <Text style={styles.primaryButtonText}>Reiniciar deck de teste</Text>
                </Pressable>
              </View>
            )}
          </>
        )}

        {tab === 'matches' && (
          <>
            <Text style={styles.pageTitle}>Matches</Text>
            {matches.length === 0 ? (
              <Text style={styles.muted}>Curta um perfil que também curtiu você para criar um match simulado.</Text>
            ) : (
              matches.map((match) => {
                const profile = mockProfiles.find((item) => item.id === match.profileId);
                if (!profile) return null;
                const last = [...messages].reverse().find((message) => message.matchId === match.id);
                return (
                  <Pressable key={match.id} style={styles.matchRow} onPress={() => setActiveMatchId(match.id)}>
                    <View style={[styles.miniAvatar, { backgroundColor: profile.gradient[0] }]}>
                      <Text style={styles.miniInitials}>{initials(profile.name)}</Text>
                    </View>
                    <View style={styles.flex}>
                      <Text style={styles.matchName}>{profile.name}</Text>
                      <Text style={styles.muted}>{last?.text ?? 'Novo match'}</Text>
                    </View>
                  </Pressable>
                );
              })
            )}

            {activeMatchId && (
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
              <Text style={styles.muted}>
                {user.location.city}, {user.location.state}, {user.location.country}
              </Text>
              <Pressable style={styles.primaryButton} onPress={() => Alert.alert('Perfil salvo localmente', 'No produto real, salvaria no Supabase com RLS.')}>
                <Text style={styles.primaryButtonText}>Salvar perfil</Text>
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
            </View>
          </>
        )}
      </ScrollView>

      <View style={styles.tabs}>
        {[
          ['discover', 'Descobrir'],
          ['matches', `Matches${matches.length ? ` (${matches.length})` : ''}`],
          ['profile', 'Perfil'],
          ['safety', 'Segurança'],
        ].map(([key, label]) => (
          <Pressable key={key} style={styles.tab} onPress={() => setTab(key as Tab)}>
            <Text style={[styles.tabText, tab === key && styles.tabActive]}>{label}</Text>
          </Pressable>
        ))}
      </View>

      <PremiumModal visible={premiumVisible} onClose={() => setPremiumVisible(false)} onSubscribe={subscribe} />
      <MatchModal
        profile={matchProfile}
        onClose={() => setMatchProfile(null)}
        onChat={() => {
          if (matchProfile) setActiveMatchId(`match-${matchProfile.id}`);
          setMatchProfile(null);
          setTab('matches');
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff7f8' },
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
  content: { padding: 18, paddingBottom: 110, gap: 16 },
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
  small: { color: theme.colors.muted, fontSize: 12, marginTop: 10 },
});
