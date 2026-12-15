import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { PREMIUM_TIERS, formatDistance } from '../domain/settings';
import type {
  AppSettings,
  AutoplayVideos,
  Preferences,
  PremiumPreferences,
  PremiumTier,
} from '../domain/types';
import { getAppTheme, type AppTheme } from '../theme';

interface Props {
  settings: AppSettings;
  preferences: Preferences;
  premium: boolean;
  likesLeft: number;
  locationLabel: string;
  locationStatus: string;
  onBack: () => void;
  onChangeSettings: (settings: AppSettings) => void;
  onChangePreferences: (preferences: Preferences) => void;
  onOpenPremium: (tier: PremiumTier) => void;
  onUseCurrentLocation: () => void;
  onApplyWorldLocation: (query: string) => void;
  onOpenSafety: () => void;
  onSignOut: () => void;
  onDeleteAccount: () => void;
  accountEmailLabel?: string;
  accountPhoneLabel?: string;
  theme?: AppTheme;
}

interface SelectorState {
  title: string;
  options: string[];
  selected: string[];
  multi?: boolean;
  onSelect: (values: string[]) => void;
}

const interestOptions = [
  'tecnologia', 'anime', 'música', 'praia', 'viagens', 'livros', 'cinema',
  'culinária', 'fotografia', 'games', 'natureza', 'arte', 'podcasts',
];
const languageOptions = ['Português', 'Inglês', 'Espanhol', 'Japonês'];

export function SettingsScreen({
  settings,
  preferences,
  premium,
  likesLeft,
  locationLabel,
  locationStatus,
  onBack,
  onChangeSettings,
  onChangePreferences,
  onOpenPremium,
  onUseCurrentLocation,
  onApplyWorldLocation,
  onOpenSafety,
  onSignOut,
  onDeleteAccount,
  accountEmailLabel = 'Não informado',
  accountPhoneLabel = 'Não informado',
  theme: providedTheme,
}: Props) {
  const [selector, setSelector] = useState<SelectorState | null>(null);
  const [locationSearch, setLocationSearch] = useState('');
  const theme = providedTheme ?? getAppTheme(settings.darkMode);
  const colors = useMemo(
    () => ({
      background: theme.colors.background,
      card: theme.colors.surface,
      cardMuted: theme.colors.surfaceMuted,
      text: theme.colors.text,
      muted: theme.colors.muted,
      border: theme.colors.border,
    }),
    [theme],
  );

  function patch(partial: Partial<AppSettings>) {
    onChangeSettings({ ...settings, ...partial });
  }

  function patchPremiumPreference(key: keyof PremiumPreferences, value: string) {
    patch({
      premiumPreferences: { ...settings.premiumPreferences, [key]: value },
    });
  }

  function openSelector(
    title: string,
    options: string[],
    selected: string[],
    onSelect: (values: string[]) => void,
    multi = false,
  ) {
    setSelector({ title, options, selected, onSelect, multi });
  }

  function openPremiumSelector(
    title: string,
    options: string[],
    selected: string[],
    onSelect: (values: string[]) => void,
    multi = false,
  ) {
    if (!premium) {
      onOpenPremium(settings.premiumTier);
      return;
    }
    openSelector(title, options, selected, onSelect, multi);
  }

  function info(title: string, message: string) {
    Alert.alert(title, message);
  }

  function confirmSignOut() {
    Alert.alert('Sair da conta?', 'Você voltará para a tela inicial do MVP. Nenhum dado real será apagado.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: onSignOut },
    ]);
  }

  function confirmDelete() {
    Alert.alert(
      'Deletar conta simulada?',
      'Isso limpa o estado local deste MVP, incluindo matches, conversas e Premium simulado. Em produção, exigiria confirmação forte, prazo de exclusão e auditoria.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Deletar conta', style: 'destructive', onPress: onDeleteAccount },
      ],
    );
  }

  const sectionTitle = (title: string) => (
    <Text style={[styles.sectionTitle, { color: colors.text }]}>{title}</Text>
  );

  const card = (children: React.ReactNode) => (
    <View style={[styles.card, { backgroundColor: colors.card }]}>{children}</View>
  );

  const row = (
    label: string,
    value: string | undefined,
    onPress: () => void,
    options: { danger?: boolean; last?: boolean; locked?: boolean } = {},
  ) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[
        styles.row,
        !options.last && { borderBottomWidth: 1, borderBottomColor: colors.border },
      ]}
      onPress={onPress}
    >
      <Text style={[styles.rowLabel, { color: options.danger ? '#fb2c55' : colors.text }]}>{label}</Text>
      {!!value && (
        <Text style={[styles.rowValue, { color: colors.muted }]} numberOfLines={2}>
          {options.locked ? '🔒 ' : ''}{value}
        </Text>
      )}
      <Text style={[styles.chevron, { color: colors.muted }]}>›</Text>
    </Pressable>
  );

  const toggleRow = (
    label: string,
    description: string | undefined,
    value: boolean,
    onValueChange: (value: boolean) => void,
    last = false,
  ) => (
    <View
      style={[
        styles.toggleRow,
        !last && { borderBottomWidth: 1, borderBottomColor: colors.border },
      ]}
    >
      <View style={styles.flex}>
        <Text style={[styles.rowLabel, { color: colors.text }]}>{label}</Text>
        {!!description && <Text style={[styles.description, { color: colors.muted }]}>{description}</Text>}
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: '#a3a3a3', true: theme.colors.primary }}
        thumbColor="#ffffff"
      />
    </View>
  );

  const stepper = (
    label: string,
    valueLabel: string,
    onDecrease: () => void,
    onIncrease: () => void,
  ) => (
    <View style={styles.stepperRow}>
      <Text style={[styles.rowLabel, styles.flex, { color: colors.text }]}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`Diminuir ${label}`} style={[styles.stepButton, { backgroundColor: colors.cardMuted }]} onPress={onDecrease}>
        <Text style={[styles.stepButtonText, { color: colors.text }]}>−</Text>
      </Pressable>
      <Text style={[styles.stepValue, { color: colors.text }]}>{valueLabel}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`Aumentar ${label}`} style={[styles.stepButton, { backgroundColor: colors.cardMuted }]} onPress={onIncrease}>
        <Text style={[styles.stepButtonText, { color: colors.text }]}>+</Text>
      </Pressable>
    </View>
  );

  const premiumPreferenceRow = (
    label: string,
    key: keyof PremiumPreferences,
    options: string[],
    last = false,
  ) =>
    row(
      label,
      settings.premiumPreferences[key],
      () =>
        openPremiumSelector(label, ['Selecionar', ...options], [settings.premiumPreferences[key]], (values) =>
          patchPremiumPreference(key, values[0] ?? 'Selecionar'),
        ),
      { last, locked: !premium },
    );

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.background }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Voltar" style={styles.backButton} onPress={onBack}>
          <Text style={[styles.backText, { color: colors.text }]}>←</Text>
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>Configurações</Text>
        <View style={styles.backButton} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.notice, { color: colors.muted }]}>
          {premium
            ? `Premium simulado ativo · ${settings.premiumTier.toUpperCase()} · curtidas ilimitadas`
            : `${likesLeft} de 30 curtidas restantes hoje · planos e compras são demonstrativos`}
        </Text>

        {PREMIUM_TIERS.map((tier) => (
          <Pressable
            key={tier.id}
            accessibilityRole="button"
            accessibilityLabel={`Conhecer ${tier.label}`}
            style={[styles.planCard, { backgroundColor: colors.card }]}
            onPress={() => onOpenPremium(tier.id)}
          >
            <View style={styles.planTitleRow}>
              <Text style={[styles.planBrand, { color: colors.text }]}>VÍNCULO</Text>
              <View style={[styles.planBadge, { backgroundColor: tier.accent }]}>
                <Text style={[styles.planBadgeText, tier.id === 'platinum' && styles.planBadgeTextDark]}>
                  {tier.label.replace('Vínculo ', '').toUpperCase()}
                </Text>
              </View>
            </View>
            <Text style={[styles.planDescription, { color: colors.text }]}>{tier.description}</Text>
            <Text style={[styles.planPrice, { color: colors.muted }]}>
              Diária R$ 10,00 · Mensal R$ 29,00 · Anual R$ 359,00 com 10% de desconto
            </Text>
          </Pressable>
        ))}

        <View style={styles.tileGrid}>
          <Pressable
            style={[styles.tile, { backgroundColor: colors.card }]}
            onPress={() => {
              patch({ superLikes: settings.superLikes + 3 });
              info('Super Curtidas simuladas', `Você agora tem ${settings.superLikes + 3}. Nenhuma compra real foi feita.`);
            }}
          >
            <Text style={[styles.tileIcon, { color: '#38bdf8' }]}>★</Text>
            <Text style={[styles.tileLabel, { color: colors.text }]}>Quero Super Curtidas</Text>
            <Text style={[styles.tileMeta, { color: colors.muted }]}>{settings.superLikes} disponíveis</Text>
          </Pressable>
          <Pressable
            style={[styles.tile, { backgroundColor: colors.card }]}
            onPress={() => {
              patch({ boosts: settings.boosts + 1 });
              info('Boost simulado', `Você agora tem ${settings.boosts + 1} destaque(s). Nenhuma compra real foi feita.`);
            }}
          >
            <Text style={[styles.tileIcon, { color: '#e879f9' }]}>✦</Text>
            <Text style={[styles.tileLabel, { color: colors.text }]}>Quero Boosts</Text>
            <Text style={[styles.tileMeta, { color: colors.muted }]}>{settings.boosts} disponível(is)</Text>
          </Pressable>
          <Pressable
            style={[styles.tile, { backgroundColor: colors.card }]}
            onPress={() => {
              if (!premium) return onOpenPremium('plus');
              const anonymousMode = !settings.anonymousMode;
              patch({ anonymousMode, visibility: anonymousMode ? 'anonymous' : 'standard' });
            }}
          >
            <Text style={[styles.tileIcon, { color: colors.text }]}>◐</Text>
            <Text style={[styles.tileLabel, { color: colors.text }]}>Usar Modo Anônimo</Text>
            <Text style={[styles.tileMeta, { color: colors.muted }]}>{settings.anonymousMode ? 'Ativado' : premium ? 'Desativado' : 'Premium'}</Text>
          </Pressable>
          <Pressable
            style={[styles.tile, { backgroundColor: colors.card }]}
            onPress={() => {
              if (!premium) return onOpenPremium('plus');
              patch({ passportMode: !settings.passportMode });
            }}
          >
            <Text style={[styles.tileIcon, { color: '#fb2c55' }]}>✈</Text>
            <Text style={[styles.tileLabel, { color: colors.text }]}>Modo Passaporte</Text>
            <Text style={[styles.tileMeta, { color: colors.muted }]}>{settings.passportMode ? 'Ativado' : premium ? 'Desativado' : 'Premium'}</Text>
          </Pressable>
        </View>

        {sectionTitle('Configurações de conta')}
        {card(
          <>
            {row('Número de telefone', accountPhoneLabel, () =>
              info('Telefone da conta', settings.phoneVerified ? 'Telefone confirmado por código. O número completo nunca é mostrado para outros usuários.' : 'Entre com telefone e confirme o código para verificar este número.'),
            )}
            {row('Telefone verificado', settings.phoneVerified ? 'Sim ✓' : 'Não', () =>
              info('Verificação de telefone', 'Este status só muda após confirmação por código SMS; ele não pode ser ligado manualmente.'),
            )}
            {row('E-mail', accountEmailLabel, () =>
              info('E-mail da conta', settings.emailVerified ? 'E-mail confirmado por código/link. O endereço completo nunca é mostrado para outros usuários.' : 'Entre com e-mail e confirme o código/link para verificar este endereço.'),
            )}
            {row('E-mail verificado', settings.emailVerified ? 'Sim ✓' : 'Não', () =>
              info('Verificação de e-mail', 'Este status só muda após confirmação por código ou link; ele não pode ser ligado manualmente.'),
            )}
            {toggleRow('Conta Google conectada', 'Vínculo social simulado.', settings.connectedGoogle, (connectedGoogle) => patch({ connectedGoogle }))}
            {toggleRow('Conta Apple conectada', 'Vínculo social simulado.', settings.connectedApple, (connectedApple) => patch({ connectedApple }), true)}
          </>,
        )}

        {sectionTitle('Ajustes de descoberta')}
        {card(
          <>
            <View style={styles.block}>
              <Text style={[styles.blockLabel, { color: colors.text }]}>Localização</Text>
              <Text style={[styles.locationValue, { color: colors.text }]}>⌖ {locationLabel}</Text>
              <Text style={[styles.description, { color: colors.muted }]}>{locationStatus}</Text>
              <View style={styles.inlineActions}>
                <Pressable style={styles.primarySmall} onPress={onUseCurrentLocation}>
                  <Text style={styles.primarySmallText}>Usar localização atual</Text>
                </Pressable>
              </View>
              <View style={styles.locationSearchRow}>
                <TextInput
                  style={[styles.input, styles.flex, { backgroundColor: colors.cardMuted, color: colors.text }]}
                  placeholder="País, estado, cidade ou local"
                  placeholderTextColor={colors.muted}
                  value={locationSearch}
                  onChangeText={setLocationSearch}
                />
                <Pressable
                  style={styles.primarySmall}
                  onPress={() => {
                    if (!premium || !settings.passportMode) {
                      if (!premium) return onOpenPremium('plus');
                      patch({ passportMode: true });
                    }
                    onApplyWorldLocation(locationSearch);
                  }}
                >
                  <Text style={styles.primarySmallText}>{premium ? 'Adicionar novo local' : '🔒 Novo local'}</Text>
                </Pressable>
              </View>
              <Text style={[styles.description, { color: colors.muted }]}>
                Mude a localização para descobrir pessoas em qualquer lugar com o Modo Passaporte Premium.
              </Text>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            {stepper(
              'Distância máxima',
              preferences.maxDistanceKm >= 1000 && premium
                ? 'Mundo todo (Plus)'
                : formatDistance(preferences.maxDistanceKm, settings.distanceUnit).replace(' de distância', ''),
              () =>
                onChangePreferences({
                  ...preferences,
                  maxDistanceKm: Math.max(5, (preferences.maxDistanceKm >= 1000 ? 130 : preferences.maxDistanceKm) - 5),
                }),
              () =>
                onChangePreferences({
                  ...preferences,
                  maxDistanceKm: premium && preferences.maxDistanceKm>=130 ? 20000 : Math.min(130, (preferences.maxDistanceKm >= 1000 ? 125 : preferences.maxDistanceKm) + 5),
                }),
            )}
            <View style={[styles.progressTrack, { backgroundColor: colors.cardMuted }]}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${Math.min(100, Math.max(3, (Math.min(preferences.maxDistanceKm, 130) / 130) * 100))}%` },
                ]}
              />
            </View>
            {toggleRow(
              'Mostrar pessoas mais longe',
              premium?'Plus/Premium: mundo todo.':'Grátis até 130 km. Mundo todo só Plus/Premium.',
              settings.expandDistance,
              (expandDistance) => {
                patch({ expandDistance });
                onChangePreferences({ ...preferences, expandDistance });
              },
            )}
            {row('Tem interesse em', settings.interestedIn, () =>
              openSelector(
                'Tem interesse em',
                ['Todas as pessoas', 'Mulheres', 'Homens', 'Pessoas não binárias'],
                [settings.interestedIn],
                (values) => patch({ interestedIn: values[0] ?? 'Todas as pessoas' }),
              ),
            )}
            {stepper('Idade mínima', String(preferences.minAge), () =>
              onChangePreferences({ ...preferences, minAge: Math.max(18, preferences.minAge - 1) }),
              () => onChangePreferences({ ...preferences, minAge: Math.min(preferences.maxAge, preferences.minAge + 1) }),
            )}
            {stepper('Idade máxima', String(preferences.maxAge), () =>
              onChangePreferences({ ...preferences, maxAge: Math.max(preferences.minAge, preferences.maxAge - 1) }),
              () => onChangePreferences({ ...preferences, maxAge: Math.min(99, preferences.maxAge + 1) }),
            )}
            {toggleRow(
              'Mostrar um pouco fora da faixa etária',
              'Se os perfis acabarem, considerar até 3 anos fora da preferência.',
              settings.expandAge,
              (expandAge) => {
                patch({ expandAge });
                onChangePreferences({ ...preferences, expandAge });
              },
              true,
            )}
          </>,
        )}

        {sectionTitle('Preferências Premium')}
        {card(
          <>
            <View style={styles.block}>
              <Text style={[styles.blockTitle, { color: colors.text }]}>Encontre quem combina com você</Text>
              <Text style={[styles.description, { color: colors.muted }]}>
                {premium
                  ? 'As preferências abaixo já afetam os perfis fictícios da descoberta.'
                  : 'Recursos demonstrativos bloqueados até ativar um plano Premium simulado.'}
              </Text>
            </View>
            {stepper('Número mínimo de fotos', String(settings.minPhotos), () =>
              patch({ minPhotos: Math.max(0, settings.minPhotos - 1) }),
              () => patch({ minPhotos: Math.min(6, settings.minPhotos + 1) }),
            )}
            {toggleRow('Somente perfis com bio (grátis)', undefined, settings.requireBio, (requireBio) => patch({ requireBio }))}
            {row(
              'Interesses',
              settings.selectedInterests.length ? settings.selectedInterests.join(', ') : 'Selecionar',
              () =>
                openPremiumSelector('Interesses', interestOptions, settings.selectedInterests, (selectedInterests) =>
                  patch({ selectedInterests }), true),
              { locked: !premium },
            )}
            {premiumPreferenceRow('Tô procurando', 'lookingFor', [
              'Relacionamento sério', 'Conhecer com calma', 'Amizade primeiro',
            ])}
            {premiumPreferenceRow('Me interesso por...', 'interestedIn', [
              'Todas as pessoas', 'Mulheres', 'Homens', 'Pessoas não binárias',
            ])}
            {row(
              'Adicionar idiomas',
              settings.selectedLanguages.length ? settings.selectedLanguages.join(', ') : 'Selecionar',
              () =>
                openPremiumSelector('Idiomas', languageOptions, settings.selectedLanguages, (selectedLanguages) =>
                  patch({ selectedLanguages }), true),
              { locked: !premium },
            )}
            {premiumPreferenceRow('Signo', 'zodiac', [
              'Áries', 'Touro', 'Gêmeos', 'Câncer', 'Leão', 'Virgem',
              'Libra', 'Escorpião', 'Sagitário', 'Capricórnio', 'Aquário', 'Peixes',
            ])}
            {premiumPreferenceRow('Formação', 'educationLevel', [
              'Graduação completa', 'Pós-graduação', 'Especialização', 'Mestrado',
            ])}
            {premiumPreferenceRow('Família', 'family', [
              'Família é prioridade', 'Quero construir', 'Ainda estou decidindo', 'Ainda não sei',
            ])}
            {premiumPreferenceRow('Estilo de comunicação', 'communicationStyle', [
              'Conversa aberta', 'Direta', 'Escuta ativa', 'Objetiva', 'Curiosa',
            ])}
            {premiumPreferenceRow('Linguagem do amor', 'loveLanguage', [
              'Tempo de qualidade', 'Palavras de afirmação', 'Atos de serviço', 'Toque e presença', 'Presentes simbólicos',
            ])}
            {premiumPreferenceRow('Pets', 'pets', [
              'Tenho cachorro', 'Tenho gato', 'Amo pets', 'Não tenho pets', 'Quero ter pet',
            ])}
            {premiumPreferenceRow('Bebida', 'drinking', ['Não bebo', 'Raramente', 'Socialmente'])}
            {premiumPreferenceRow('Você fuma?', 'smoking', ['Não fumo', 'Às vezes', 'Fumo'])}
            {premiumPreferenceRow('Atividade física', 'physicalActivity', [
              'Caminhadas', 'Academia', 'Pilates', 'Ioga', 'Natação', 'Dança', 'Trilhas',
            ], true)}
          </>,
        )}

        {sectionTitle('Controlar visibilidade')}
        {card(
          <>
            <Pressable
              style={styles.visibilityOption}
              onPress={() => patch({ visibility: 'standard', anonymousMode: false })}
            >
              <View style={styles.flex}>
                <Text style={[styles.rowLabel, { color: colors.text }]}>Padrão</Text>
                <Text style={[styles.description, { color: colors.muted }]}>Você aparecerá na pilha de perfis.</Text>
              </View>
              {settings.visibility === 'standard' && <Text style={styles.check}>✓</Text>}
            </Pressable>
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <Pressable
              style={styles.visibilityOption}
              onPress={() => {
                if (!premium) return onOpenPremium('plus');
                patch({ visibility: 'anonymous', anonymousMode: true });
              }}
            >
              <View style={styles.flex}>
                <Text style={[styles.rowLabel, { color: colors.text }]}>Modo Anônimo {!premium ? '· PLUS' : ''}</Text>
                <Text style={[styles.description, { color: colors.muted }]}>
                  Você aparecerá apenas para as pessoas que curtir.
                </Text>
              </View>
              {settings.visibility === 'anonymous' && <Text style={styles.check}>✓</Text>}
            </Pressable>
          </>,
        )}

        {sectionTitle('Permitir exibição')}
        {card(
          toggleRow(
            'Permitir exibição',
            'Ao desativar, seu perfil fica oculto da pilha e a descoberta é pausada; matches existentes continuam podendo conversar.',
            settings.showProfile,
            (showProfile) => patch({ showProfile }),
            true,
          ),
        )}

        {sectionTitle('Quem pode mandar mensagem')}
        {card(
          <>
            {toggleRow(
              'Chat com perfil verificado',
              'Priorizar conversas com pessoas que concluíram a verificação de identidade/idade.',
              settings.verifiedChatOnly,
              (verifiedChatOnly) => patch({ verifiedChatOnly }),
            )}
            {row('Bloquear contatos', 'Gerenciar', () =>
              info('Bloquear contatos', 'Conceito de privacidade: importar contatos só com consentimento explícito e uso limitado a evitar encontros indesejados.'),
              { last: true },
            )}
          </>,
        )}

        {sectionTitle('Aparência e experiência')}
        {card(
          <>
            {toggleRow('Modo escuro', 'Fundo preto e letras brancas. Desligado: fundo branco e letras pretas em todo o app.', settings.darkMode, (darkMode) => patch({ darkMode }))}
            {toggleRow(
              'Feedback tátil por deslizamento',
              'Vibração sutil ao curtir, passar ou dar Super Curtir.',
              settings.haptics,
              (haptics) => patch({ haptics }),
            )}
            {row('Reproduzir vídeos automaticamente', settings.autoplayVideos === 'always' ? 'Sempre' : settings.autoplayVideos === 'wifi' ? 'Somente Wi-Fi' : 'Nunca', () =>
              openSelector('Reproduzir vídeos automaticamente', ['Sempre', 'Somente Wi-Fi', 'Nunca'], [
                settings.autoplayVideos === 'always' ? 'Sempre' : settings.autoplayVideos === 'wifi' ? 'Somente Wi-Fi' : 'Nunca',
              ], (values) =>
                patch({
                  autoplayVideos: (values[0] === 'Sempre' ? 'always' : values[0] === 'Nunca' ? 'never' : 'wifi') as AutoplayVideos,
                }),
              ),
            )}
            {row('Gerenciar dados de fotos', 'Privacidade', () =>
              info('Dados de fotos', 'Em produção: remover metadados de localização, moderar imagens e permitir excluir fotos e dados associados.'),
            )}
            {toggleRow(
              'Compartilhar dados de foto',
              'Permitir uso demonstrativo de metadados não sensíveis para melhorar o perfil.',
              settings.photoDataSharing,
              (photoDataSharing) => patch({ photoDataSharing }),
              true,
            )}
          </>,
        )}

        {sectionTitle('Perfil online')}
        {card(
          <>
            <View style={styles.block}>
              <Text style={[styles.blockLabel, { color: colors.text }]}>Nome de usuário</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.cardMuted, color: colors.text }]}
                value={settings.username}
                autoCapitalize="none"
                onChangeText={(username) => patch({ username: username.replace(/\s+/g, '.').toLowerCase() })}
              />
              <Text style={[styles.description, { color: colors.muted }]}>
                URL demonstrativa: vinculo.exemplo/@{settings.username || 'usuario'}
              </Text>
            </View>
            {row('Ver perfil', 'Apresentação', () =>
              info('Perfil online', 'A apresentação completa já aparece ao abrir um perfil na descoberta.'),
            )}
            {row('Compartilhar minha URL', 'Copiar conceito', () =>
              info('URL demonstrativa', `vinculo.exemplo/@${settings.username || 'usuario'}`),
              { last: true },
            )}
          </>,
        )}

        {sectionTitle('Modos')}
        {card(
          <>
            {toggleRow('Encontro em dupla', 'Conceito para conhecer outro par com consentimento de todos.', settings.modes.doubleDate, (doubleDate) =>
              patch({ modes: { ...settings.modes, doubleDate } }))}
            {toggleRow('Rolês em grupo', 'Conceito de encontros sociais em grupo com moderação.', settings.modes.group, (group) =>
              patch({ modes: { ...settings.modes, group } }))}
            {toggleRow('Modo Música', 'Mostrar gosto musical no perfil, sem áudio protegido.', settings.modes.music, (music) =>
              patch({ modes: { ...settings.modes, music } }))}
            {toggleRow('Modo Astrologia', 'Compatibilidade divertida por signo, sem substituir conversa.', settings.modes.astrology, (astrology) =>
              patch({ modes: { ...settings.modes, astrology } }), true)}
          </>,
        )}

        {sectionTitle('Status e notificações')}
        {card(
          <>
            {toggleRow('Status ativo', 'Mostrar quando você esteve ativo recentemente.', settings.activeStatus, (activeStatus) => patch({ activeStatus }))}
            {toggleRow('Notificações', 'Matches, mensagens e alertas importantes.', settings.notifications, (notifications) => patch({ notifications }))}
            {toggleRow('E-mail', 'Resumo e novidades por e-mail.', settings.emailNotifications, (emailNotifications) => patch({ emailNotifications }), true)}
          </>,
        )}

        {sectionTitle('Unidades')}
        {card(
          <View style={styles.block}>
            <Text style={[styles.blockLabel, { color: colors.text }]}>Mostrar distâncias em</Text>
            <View style={styles.segmented}>
              {(['km', 'mi'] as const).map((unit) => (
                <Pressable
                  key={unit}
                  accessibilityRole="button"
                  accessibilityState={{ selected: settings.distanceUnit === unit }}
                  style={[
                    styles.segment,
                    { backgroundColor: settings.distanceUnit === unit ? theme.colors.primary : colors.cardMuted },
                  ]}
                  onPress={() => patch({ distanceUnit: unit })}
                >
                  <Text style={[styles.segmentText, { color: settings.distanceUnit === unit ? '#ffffff' : colors.text }]}>
                    {unit}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>,
        )}

        {sectionTitle('Conta de pagamento')}
        {card(
          <>
            {row('Gerenciar conta de pagamento', 'Simulado', () =>
              info('Pagamento simulado', 'Nenhuma cobrança real neste MVP. Em produção, assinaturas digitais devem usar a loja oficial e validação no servidor.'),
            )}
            {row('Gerenciar assinatura da loja', 'Google Play / App Store', () =>
              info('Assinatura da loja', 'O gerenciamento real ficaria na conta da loja onde a assinatura foi comprada.'),
            )}
            {row('Restaurar compra', 'Demonstrativo', () =>
              info('Restaurar compra', premium ? 'Premium simulado já está ativo neste aparelho.' : 'Nenhuma compra real encontrada neste MVP.'),
              { last: true },
            )}
          </>,
        )}

        {sectionTitle('Ajuda e comunidade')}
        {card(
          <>
            {row('Ajuda e suporte', undefined, () =>
              info('Ajuda e suporte', 'Canal demonstrativo. Em produção, inclua atendimento, prazos e acessibilidade.'),
            )}
            {row('Denunciar um problema', undefined, () =>
              info('Denunciar problema', 'Descreva o problema sem enviar senhas, códigos ou documentos.'),
            )}
            {row('Diretrizes da comunidade', undefined, () =>
              info('Diretrizes da comunidade', 'Respeito, consentimento, apenas adultos, nada de assédio, golpes, spam ou conteúdo ilegal.'),
            )}
            {row('Dicas de segurança', undefined, onOpenSafety)}
            {row('Central de Segurança', undefined, onOpenSafety)}
            {row('Compartilhar Vínculo', undefined, () =>
              info('Compartilhar Vínculo', 'Convite demonstrativo para conhecer o app de relacionamento sério.'),
              { last: true },
            )}
          </>,
        )}

        {sectionTitle('Privacidade e legal')}
        {card(
          <>
            {row('Política de Cookies', undefined, () =>
              info('Cookies', 'Conceito para web: explicar cookies essenciais, analytics e escolhas do usuário.'),
            )}
            {row('Política de Privacidade', undefined, () =>
              info('Privacidade', 'Explicar dados coletados, finalidade, retenção, direitos LGPD/GDPR e exclusão.'),
            )}
            {row('Preferências de privacidade', undefined, () =>
              info('Preferências de privacidade', 'Controles de visibilidade, localização aproximada, contatos e comunicações ficam nesta tela.'),
            )}
            {row('Licenças', undefined, () =>
              info('Licenças', 'Bibliotecas de código aberto mantêm suas licenças originais; identidade e conteúdo do Vínculo são próprios.'),
            )}
            {row('Termos de serviço', undefined, () =>
              info('Termos de serviço', 'Uso apenas por adultos, conduta respeitosa, moderação, assinaturas e encerramento de conta.'),
              { last: true },
            )}
          </>,
        )}

        <Pressable style={[styles.accountButton, { backgroundColor: colors.card }]} onPress={confirmSignOut}>
          <Text style={[styles.accountButtonText, { color: colors.text }]}>Sair</Text>
        </Pressable>
        <Text style={[styles.version, { color: colors.muted }]}>♥ Vínculo · MVP demonstrativo · versão 0.1.0</Text>
        <Pressable style={[styles.accountButton, { backgroundColor: colors.card }]} onPress={confirmDelete}>
          <Text style={styles.deleteText}>Deletar conta</Text>
        </Pressable>
      </ScrollView>

      <Modal visible={!!selector} transparent animationType="slide" onRequestClose={() => setSelector(null)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>{selector?.title}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Fechar seleção" onPress={() => setSelector(null)}>
                <Text style={[styles.modalClose, { color: colors.muted }]}>×</Text>
              </Pressable>
            </View>
            <ScrollView>
              {selector?.options.map((option) => {
                const selected = selector.selected.includes(option);
                return (
                  <Pressable
                    key={option}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    style={[styles.optionRow, { borderBottomColor: colors.border }]}
                    onPress={() => {
                      if (!selector) return;
                      if (selector.multi) {
                        const next = selected
                          ? selector.selected.filter((item) => item !== option)
                          : [...selector.selected, option];
                        setSelector({ ...selector, selected: next });
                        selector.onSelect(next);
                      } else {
                        selector.onSelect([option]);
                        setSelector(null);
                      }
                    }}
                  >
                    <Text style={[styles.optionText, { color: colors.text }]}>{option}</Text>
                    {selected && <Text style={styles.check}>✓</Text>}
                  </Pressable>
                );
              })}
            </ScrollView>
            {selector?.multi && (
              <Pressable style={styles.doneButton} onPress={() => setSelector(null)}>
                <Text style={styles.doneButtonText}>Concluir</Text>
              </Pressable>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    minHeight: 64,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  backText: { fontSize: 34, lineHeight: 38, fontWeight: '700' },
  title: { fontSize: 25, fontWeight: '900' },
  content: { paddingHorizontal: 16, paddingBottom: 122, gap: 14 },
  notice: { lineHeight: 20, paddingHorizontal: 4 },
  planCard: { borderRadius: 28, padding: 22, alignItems: 'center', gap: 10 },
  planTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  planBrand: { fontSize: 34, fontWeight: '900', letterSpacing: 1 },
  planBadge: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  planBadgeText: { color: '#ffffff', fontWeight: '900', fontSize: 12 },
  planBadgeTextDark: { color: '#0f172a' },
  planDescription: { textAlign: 'center', fontSize: 17, lineHeight: 24, fontWeight: '600' },
  planPrice: { textAlign: 'center', lineHeight: 20 },
  tileGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  tile: {
    width: '48.5%', minHeight: 128, borderRadius: 26, padding: 16,
    alignItems: 'center', justifyContent: 'center', gap: 7,
  },
  tileIcon: { fontSize: 34, fontWeight: '900' },
  tileLabel: { fontSize: 16, fontWeight: '800', textAlign: 'center' },
  tileMeta: { fontSize: 13, textAlign: 'center' },
  sectionTitle: { fontSize: 22, fontWeight: '900', marginTop: 12, marginBottom: -2 },
  card: { borderRadius: 28, overflow: 'hidden' },
  row: {
    minHeight: 64, paddingHorizontal: 18, paddingVertical: 14,
    flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  rowLabel: { flex: 1, fontSize: 17, fontWeight: '700', lineHeight: 23 },
  rowValue: { maxWidth: '42%', textAlign: 'right', fontSize: 15, lineHeight: 20 },
  chevron: { fontSize: 28, lineHeight: 30 },
  toggleRow: {
    minHeight: 68, paddingHorizontal: 18, paddingVertical: 13,
    flexDirection: 'row', alignItems: 'center', gap: 14,
  },
  flex: { flex: 1 },
  description: { lineHeight: 20, marginTop: 3 },
  block: { padding: 18, gap: 10 },
  blockLabel: { fontSize: 17, fontWeight: '800' },
  blockTitle: { fontSize: 19, fontWeight: '900' },
  locationValue: { fontSize: 19, fontWeight: '800' },
  inlineActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  locationSearchRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  input: { borderRadius: 14, paddingHorizontal: 13, paddingVertical: 11 },
  primarySmall: {
    backgroundColor: '#be123c', borderRadius: 999,
    paddingHorizontal: 14, paddingVertical: 10, alignItems: 'center', justifyContent: 'center',
  },
  primarySmallText: { color: '#ffffff', fontWeight: '900' },
  divider: { height: 1, marginHorizontal: 18 },
  stepperRow: {
    minHeight: 64, paddingHorizontal: 18, paddingVertical: 10,
    flexDirection: 'row', alignItems: 'center', gap: 10,
  },
  stepButton: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  stepButtonText: { fontSize: 24, fontWeight: '900', lineHeight: 27 },
  stepValue: { minWidth: 74, textAlign: 'center', fontSize: 16, fontWeight: '900' },
  progressTrack: { height: 8, borderRadius: 999, marginHorizontal: 18, marginBottom: 8, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 999, backgroundColor: '#be123c' },
  visibilityOption: {
    minHeight: 76, paddingHorizontal: 18, paddingVertical: 14,
    flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  check: { color: '#e11d63', fontSize: 25, fontWeight: '900' },
  segmented: { flexDirection: 'row', gap: 0, borderRadius: 14, overflow: 'hidden' },
  segment: { flex: 1, paddingVertical: 13, alignItems: 'center' },
  segmentText: { fontWeight: '900', fontSize: 16 },
  accountButton: { borderRadius: 24, padding: 18, alignItems: 'center' },
  accountButtonText: { fontSize: 17, fontWeight: '900' },
  deleteText: { color: '#fb2c55', fontSize: 17, fontWeight: '900' },
  version: { textAlign: 'center', paddingVertical: 8 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.62)', justifyContent: 'flex-end' },
  modalSheet: { maxHeight: '82%', borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 20 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  modalTitle: { fontSize: 23, fontWeight: '900', flex: 1 },
  modalClose: { fontSize: 34, lineHeight: 36, paddingHorizontal: 8 },
  optionRow: {
    minHeight: 58, paddingVertical: 13, borderBottomWidth: 1,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12,
  },
  optionText: { flex: 1, fontSize: 17, fontWeight: '700' },
  doneButton: {
    backgroundColor: '#be123c', borderRadius: 999,
    padding: 15, alignItems: 'center', marginTop: 16,
  },
  doneButtonText: { color: '#ffffff', fontWeight: '900' },
});
