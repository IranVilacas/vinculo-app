import React, { useEffect, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { compatibility, initials } from '../domain/logic';
import { formatDistance } from '../domain/settings';
import type { DistanceUnit, Profile, SwipeAction } from '../domain/types';
import { darkTheme, type AppTheme } from '../theme';

interface Props {
  profile: Profile | null;
  currentInterests: string[];
  distanceUnit?: DistanceUnit;
  theme?: AppTheme;
  onClose: () => void;
  onSwipe: (action: SwipeAction, profile: Profile) => void;
  onMessage: (profile: Profile) => void;
  onReport: (profile: Profile) => void;
  onBlock: (profile: Profile) => void;
}

function distanceLabel(distanceKm: number, unit: DistanceUnit): string {
  if (!Number.isFinite(distanceKm)) return 'Distância aproximada não informada';
  return `Aproximadamente ${formatDistance(distanceKm, unit).replace(/^a /, '')}`;
}

function InfoRow({ icon, label, value, styles }: { icon: string; label: string; value?: string; styles: ReturnType<typeof createStyles> }) {
  if (!value) return null;
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoIcon}>{icon}</Text>
      <View style={styles.flex}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

function Section({ icon, title, children, styles }: { icon: string; title: string; children: React.ReactNode; styles: ReturnType<typeof createStyles> }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{icon}  {title}</Text>
      {children}
    </View>
  );
}

export function ProfileDetails({
  profile,
  currentInterests,
  distanceUnit = 'km',
  theme = darkTheme,
  onClose,
  onSwipe,
  onMessage,
  onReport,
  onBlock,
}: Props) {
  const styles = createStyles(theme);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [showAllInterests, setShowAllInterests] = useState(false);

  useEffect(() => {
    setGalleryIndex(0);
    setShowAllInterests(false);
  }, [profile?.id]);

  if (!profile) return null;

  const presentation = profile.presentation;
  const galleryLabels = presentation.galleryLabels.length
    ? presentation.galleryLabels
    : ['Perfil fictício', 'Interesses', 'Valores', 'Conversa'];
  const panelColors = [profile.gradient[0], profile.gradient[1], '#123c69', '#6d28d9', '#0f766e'];
  const visibleInterests = showAllInterests ? profile.interests : profile.interests.slice(0, 6);

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <Text style={styles.headerName}>
            {profile.name}, {profile.age}{profile.verifiedConcept ? '  ✓' : ''}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fechar apresentação do perfil"
            style={styles.closeButton}
            onPress={onClose}
          >
            <Text style={styles.closeText}>↓</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View
            style={[styles.gallery, { backgroundColor: panelColors[galleryIndex % panelColors.length] }]}
            accessibilityLabel={`Painel fictício ${galleryIndex + 1} de ${galleryLabels.length}: ${galleryLabels[galleryIndex]}`}
          >
            <View style={[styles.glow, styles.glowOne, { backgroundColor: profile.gradient[1] }]} />
            <View style={[styles.glow, styles.glowTwo, { backgroundColor: profile.gradient[0] }]} />
            <View style={styles.indicators}>
              {galleryLabels.map((label, index) => (
                <View
                  key={`${label}-${index}`}
                  style={[styles.indicator, index === galleryIndex && styles.indicatorActive]}
                />
              ))}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Painel anterior"
              style={[styles.galleryZone, styles.galleryZoneLeft]}
              onPress={() => setGalleryIndex((current) => Math.max(0, current - 1))}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Próximo painel"
              style={[styles.galleryZone, styles.galleryZoneRight]}
              onPress={() => setGalleryIndex((current) => Math.min(galleryLabels.length - 1, current + 1))}
            />
            {profile.photoUrls?.[galleryIndex] ? (
              <Image source={{uri:profile.photoUrls[galleryIndex]}} style={styles.galleryPhoto} resizeMode="cover" />
            ) : (
              <View style={styles.avatarWrap} pointerEvents="none">
                <View style={styles.avatarRing}><Text style={styles.initials}>{initials(profile.name)}</Text></View>
                <Text style={styles.galleryLabel}>{galleryLabels[galleryIndex]}</Text>
                <Text style={styles.fictionalNote}>Perfil fictício adulto · ilustração própria</Text>
              </View>
            )}
            <View style={styles.compatibilityBadge}>
              <Text style={styles.compatibilityText}>
                {compatibility(currentInterests, profile)}% compatível
              </Text>
            </View>
          </View>

          <Section styles={styles} icon="⌕" title="Tô procurando">
            <Text style={styles.lookingFor}>{presentation.lookingForLabel}</Text>
            <View style={styles.chipRow}>
              <Text style={styles.darkChip}>{presentation.lookingForChip}</Text>
              {profile.values.slice(0, 2).map((value) => (
                <Text key={value} style={styles.darkChip}>{value}</Text>
              ))}
            </View>
          </Section>

          <Section styles={styles} icon="❝" title="Sobre mim">
            <Text style={styles.bodyText}>{profile.bio}</Text>
            {profile.prompts.map((prompt) => (
              <Text key={prompt} style={styles.promptText}>“{prompt}”</Text>
            ))}
          </Section>

          <Section styles={styles} icon="▣" title="Informações básicas">
            <InfoRow styles={styles} icon="⌖" label="Distância" value={distanceLabel(profile.distanceKm, distanceUnit)} />
            <InfoRow styles={styles}
              icon="↕"
              label="Altura"
              value={presentation.heightCm ? `${presentation.heightCm} cm` : undefined}
            />
            <InfoRow styles={styles} icon="▤" label="Ocupação" value={profile.occupation} />
            <InfoRow styles={styles} icon="🎓" label="Formação" value={presentation.education} />
            <InfoRow styles={styles}
              icon="⌂"
              label="Cidade"
              value={[profile.location.city, profile.location.state, profile.location.country]
                .filter(Boolean)
                .join(', ')}
            />
            <InfoRow styles={styles} icon="◎" label="Pronomes" value={presentation.pronouns} />
            <InfoRow styles={styles} icon="♡" label="Orientação" value={presentation.orientation} />
            <InfoRow styles={styles} icon="文" label="Idiomas" value={presentation.languages.join(', ')} />
          </Section>

          <Section styles={styles} icon="❝" title="Meu talento secreto é...">
            <Text style={styles.secretTalent}>{presentation.secretTalent}</Text>
          </Section>

          <Section styles={styles} icon="▦" title="Mais sobre mim">
            <InfoRow styles={styles} icon="⌂" label="Família" value={presentation.family} />
            <InfoRow styles={styles} icon="♡" label="Linguagem do amor" value={presentation.loveLanguage} />
            <InfoRow styles={styles} icon="🎓" label="Formação" value={presentation.educationLevel} />
            <InfoRow styles={styles} icon="◌" label="Estilo de comunicação" value={presentation.communicationStyle} />
          </Section>

          <Section styles={styles} icon="▦" title="Estilo de vida">
            <InfoRow styles={styles} icon="🏃" label="Atividade física" value={presentation.physicalActivity} />
            <InfoRow styles={styles} icon="◍" label="Bebida" value={presentation.drinking} />
            <InfoRow styles={styles} icon="○" label="Você fuma?" value={presentation.smoking} />
            <InfoRow styles={styles} icon="@" label="Redes sociais" value={presentation.socialMedia} />
          </Section>

          <Section styles={styles} icon="✦" title="Interesses">
            <View style={styles.chipRow}>
              {visibleInterests.map((interest) => (
                <Text key={interest} style={styles.darkChip}>{interest}</Text>
              ))}
            </View>
            {profile.interests.length > 6 && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={showAllInterests ? 'Mostrar menos interesses' : 'Ver todos os interesses'}
                style={styles.expandButton}
                onPress={() => setShowAllInterests((current) => !current)}
              >
                <Text style={styles.expandText}>
                  {showAllInterests ? 'Ver menos' : `Ver todos os ${profile.interests.length}`} {showAllInterests ? '⌃' : '⌄'}
                </Text>
              </Pressable>
            )}
          </Section>

          <Section styles={styles} icon="♪" title="Minha música">
            <View style={styles.musicRow}>
              <View style={[styles.musicCover, { backgroundColor: profile.gradient[0] }]}>
                <Text style={styles.musicPlay}>▶</Text>
              </View>
              <View style={styles.flex}>
                <Text style={styles.musicTitle}>{presentation.music.title}</Text>
                <Text style={styles.muted}>{presentation.music.artist}</Text>
                <Text style={styles.musicNote}>{presentation.music.note}</Text>
              </View>
            </View>
          </Section>

          <View style={styles.safetyRow}>
            <Pressable accessibilityRole="button" onPress={() => onReport(profile)}>
              <Text style={styles.safetyLink}>Denunciar perfil</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => onBlock(profile)}>
              <Text style={styles.safetyLink}>Bloquear perfil</Text>
            </Pressable>
          </View>
        </ScrollView>

        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Passar ${profile.name}`}
            style={[styles.action, styles.actionLarge]}
            onPress={() => onSwipe('pass', profile)}
          >
            <Text style={[styles.actionText, styles.passText]}>×</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Super Curtir ${profile.name}`}
            style={[styles.action, styles.actionSmall]}
            onPress={() => onSwipe('super', profile)}
          >
            <Text style={[styles.actionText, styles.superText]}>★</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Curtir ${profile.name}`}
            style={[styles.action, styles.actionLarge]}
            onPress={() => onSwipe('like', profile)}
          >
            <Text style={[styles.actionText, styles.likeText]}>♥</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Mensagem para ${profile.name} após match`}
            style={[styles.action, styles.actionSmall]}
            onPress={() => onMessage(profile)}
          >
            <Text style={[styles.actionText, styles.messageText]}>➤</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function createStyles(theme: AppTheme) {
  return StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  flex: { flex: 1 },
  header: {
    minHeight: 82,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: theme.colors.background,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  headerName: { flex: 1, color: theme.colors.text, fontSize: 34, lineHeight: 40, fontWeight: '900' },
  closeButton: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surfaceMuted,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  closeText: { color: theme.colors.text, fontSize: 28, fontWeight: '900' },
  content: { paddingHorizontal: 12, paddingBottom: 132, gap: 14 },
  gallery: {
    height: 540,
    borderRadius: 28,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  glow: { position: 'absolute', borderRadius: 999, opacity: 0.42 },
  glowOne: { width: 390, height: 390, right: -150, top: -90 },
  glowTwo: { width: 330, height: 330, left: -170, bottom: 40, opacity: 0.3 },
  indicators: {
    position: 'absolute',
    top: 16,
    left: 18,
    right: 18,
    zIndex: 5,
    flexDirection: 'row',
    gap: 6,
  },
  indicator: { flex: 1, height: 4, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.38)' },
  indicatorActive: { backgroundColor: theme.colors.white },
  galleryZone: { position: 'absolute', top: 42, bottom: 0, width: '46%', zIndex: 4 },
  galleryZoneLeft: { left: 0 },
  galleryZoneRight: { right: 0 },
  avatarWrap: { alignItems: 'center', paddingHorizontal: 24 },
  galleryPhoto:{position:'absolute',left:0,right:0,top:0,bottom:0,width:'100%',height:'100%'},
  avatarRing: {
    width: 196,
    height: 196,
    borderRadius: 98,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.72)',
  },
  initials: { color: theme.colors.white, fontSize: 78, fontWeight: '900' },
  galleryLabel: {
    marginTop: 18,
    color: theme.colors.text,
    fontSize: 20,
    fontWeight: '900',
    backgroundColor: theme.dark ? 'rgba(0,0,0,0.82)' : 'rgba(255,255,255,0.88)',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 8,
    overflow: 'hidden',
  },
  fictionalNote: { marginTop: 10, color: theme.colors.text, backgroundColor: theme.dark ? 'rgba(0,0,0,0.82)' : 'rgba(255,255,255,0.88)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, overflow: 'hidden', fontWeight: '700' },
  compatibilityBadge: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    zIndex: 6,
    backgroundColor: theme.dark ? 'rgba(0,0,0,0.82)' : 'rgba(255,255,255,0.88)',
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  compatibilityText: { color: theme.colors.text, fontWeight: '900' },
  section: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 26,
    padding: 20,
    gap: 12,
  },
  sectionTitle: { color: theme.colors.muted, fontSize: 18, fontWeight: '900' },
  lookingFor: { color: theme.colors.text, fontSize: 27, lineHeight: 33, fontWeight: '900' },
  bodyText: { color: theme.colors.text, fontSize: 18, lineHeight: 27 },
  promptText: { color: theme.colors.muted, fontSize: 16, lineHeight: 23, fontStyle: 'italic' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  darkChip: {
    color: theme.colors.text,
    backgroundColor: theme.colors.chipBackground,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 11,
    overflow: 'hidden',
    fontSize: 16,
    fontWeight: '700',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 13,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  infoIcon: { width: 28, color: theme.colors.muted, fontSize: 20, textAlign: 'center' },
  infoLabel: { color: theme.colors.muted, fontSize: 14, fontWeight: '700' },
  infoValue: { color: theme.colors.text, fontSize: 18, lineHeight: 24, marginTop: 2 },
  secretTalent: { color: theme.colors.text, fontSize: 30, lineHeight: 37, fontWeight: '900' },
  expandButton: {
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  expandText: { color: theme.colors.primary, fontSize: 16, fontWeight: '800' },
  musicRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  musicCover: {
    width: 92,
    height: 92,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  musicPlay: { color: theme.colors.white, fontSize: 30, fontWeight: '900' },
  musicTitle: { color: theme.colors.text, fontSize: 21, lineHeight: 26, fontWeight: '900' },
  muted: { color: theme.colors.muted, fontSize: 16, lineHeight: 22, marginTop: 3 },
  musicNote: { color: theme.colors.muted, fontSize: 13, lineHeight: 18, marginTop: 5 },
  safetyRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 28,
    paddingVertical: 8,
  },
  safetyLink: { color: theme.colors.primaryDark, fontWeight: '800', padding: 8 },
  actions: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    minHeight: 104,
    paddingHorizontal: 34,
    paddingTop: 12,
    paddingBottom: 18,
    backgroundColor: theme.colors.background,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  action: {
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surfaceMuted,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  actionSmall: { width: 56, height: 56 },
  actionLarge: { width: 72, height: 72 },
  actionText: { fontWeight: '900' },
  passText: { color: theme.colors.text, fontSize: 43, lineHeight: 46 },
  superText: { color: '#38bdf8', fontSize: 29 },
  likeText: { color: '#fb2c55', fontSize: 35 },
  messageText: { color: '#a78bfa', fontSize: 25, transform: [{ rotate: '-8deg' }] },
  });
}
