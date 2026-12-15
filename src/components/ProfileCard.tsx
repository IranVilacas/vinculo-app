import React, { useEffect, useRef, useState } from 'react';
import { Image, Animated, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { compatibility, initials } from '../domain/logic';
import { formatDistance } from '../domain/settings';
import type { DistanceUnit, Profile, SwipeAction } from '../domain/types';
import { darkTheme, type AppTheme } from '../theme';

interface Props {
  profile: Profile;
  currentInterests: string[];
  distanceUnit?: DistanceUnit;
  theme?: AppTheme;
  onSwipe: (action: SwipeAction) => void;
  onOpenDetails: (profile: Profile) => void;
}


export function ProfileCard({ profile, currentInterests, distanceUnit = 'km', theme = darkTheme, onSwipe, onOpenDetails }: Props) {
  const styles = createStyles(theme);
  const pan = useRef(new Animated.ValueXY()).current;
  const [photoIndex, setPhotoIndex] = useState(0);

  useEffect(() => {
    setPhotoIndex(0);
    pan.setValue({ x: 0, y: 0 });
  }, [pan, profile.id]);

  const responder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dx) > 8,
      onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], {
        useNativeDriver: false,
      }),
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dx > 110) onSwipe('like');
        else if (gesture.dx < -110) onSwipe('pass');
        else {
          Animated.spring(pan, {
            toValue: { x: 0, y: 0 },
            useNativeDriver: false,
          }).start();
        }
      },
    }),
  ).current;

  const rotate = pan.x.interpolate({
    inputRange: [-180, 0, 180],
    outputRange: ['-7deg', '0deg', '7deg'],
  });
  const likeOpacity = pan.x.interpolate({
    inputRange: [24, 110],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const passOpacity = pan.x.interpolate({
    inputRange: [-110, -24],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const panelColors = [profile.gradient[0], profile.gradient[1], '#123c69', '#6d28d9'];
  const panelLabels = profile.presentation.galleryLabels.length
    ? profile.presentation.galleryLabels
    : ['Perfil fictício', 'Interesses', 'Valores', 'Conversa'];

  return (
    <Animated.View
      {...responder.panHandlers}
      style={[
        styles.card,
        { backgroundColor: panelColors[photoIndex], transform: [{ translateX: pan.x }, { translateY: pan.y }, { rotate }] },
      ]}
    >
      <View style={[styles.glow, styles.glowOne, { backgroundColor: profile.gradient[1] }]} />
      <View style={[styles.glow, styles.glowTwo, { backgroundColor: profile.gradient[0] }]} />
      <View style={styles.horizon} />
      <View style={styles.sun} />

      <View style={styles.photoIndicators} accessibilityLabel={`Foto fictícia ${photoIndex + 1} de ${panelLabels.length}`}>
        {panelLabels.map((label, index) => (
          <View key={`${label}-${index}`} style={[styles.photoIndicator, index === photoIndex && styles.photoIndicatorActive]} />
        ))}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Painel anterior do perfil"
        style={[styles.photoZone, styles.photoZoneLeft]}
        onPress={() => setPhotoIndex((current) => Math.max(0, current - 1))}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Próximo painel do perfil"
        style={[styles.photoZone, styles.photoZoneRight]}
        onPress={() => setPhotoIndex((current) => Math.min(panelLabels.length - 1, current + 1))}
      />

      <Animated.View style={[styles.stamp, styles.likeStamp, { opacity: likeOpacity }]}>
        <Text style={styles.stampText}>CURTIR</Text>
      </Animated.View>
      <Animated.View style={[styles.stamp, styles.passStamp, { opacity: passOpacity }]}>
        <Text style={styles.stampText}>PASSAR</Text>
      </Animated.View>

      <View style={styles.avatarWrap} pointerEvents="none">
        <View style={styles.avatarRing}>
          <Text style={styles.initials}>{initials(profile.name)}</Text>
        </View>
        {profile.photoUrls?.[photoIndex] ? <Image source={{uri:profile.photoUrls[photoIndex]}} style={styles.photoImage} /> : <Text style={styles.panelLabel}>{panelLabels[photoIndex]}</Text>}
      </View>

      <View style={styles.compatibility}>
        <Text style={styles.compatibilityText}>{compatibility(currentInterests, profile)}% compatível</Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Abrir apresentação completa de ${profile.name}`}
        style={styles.detailsButton}
        onPress={() => onOpenDetails(profile)}
      >
        <Text style={styles.detailsButtonText}>↑</Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Ver perfil completo de ${profile.name}`}
        style={styles.info}
        onPress={() => onOpenDetails(profile)}
      >
        <View style={styles.proximityBadge}>
          <Text style={styles.proximityText}>{profile.distanceKm <= 50 ? 'Perto de mim' : 'Descoberta'}</Text>
        </View>

        <Text style={styles.name}>
          {profile.name} {profile.age}
          {profile.verifiedConcept ? '  ✓' : ''}
        </Text>
        <Text style={styles.distance}>⌖ {formatDistance(profile.distanceKm, distanceUnit)}</Text>
        <Text style={styles.meta}>
          {profile.occupation} · {profile.location.city}, {profile.location.state} · {profile.location.country}
        </Text>
        <Text style={styles.bio} numberOfLines={2}>{profile.bio}</Text>

        <View style={styles.chips}>
          {profile.interests.slice(0, 4).map((interest) => (
            <Text key={interest} style={styles.chip}>{interest}</Text>
          ))}
        </View>

        <Text style={styles.prompt} numberOfLines={2}>“{profile.prompts[0]}”</Text>
        <Text style={styles.detailsHint}>Toque para ver a apresentação completa</Text>
      </Pressable>
    </Animated.View>
  );
}

function createStyles(theme: AppTheme) {
  const panelBackground = theme.dark ? 'rgba(0,0,0,0.82)' : 'rgba(255,255,255,0.88)';
  const chipBackground = theme.dark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.08)';
  return StyleSheet.create({
  card: {
    flex: 1,
    minHeight: 520,
    borderRadius: 30,
    overflow: 'hidden',
  },
  glow: { position: 'absolute', borderRadius: 999, opacity: 0.42 },
  glowOne: { width: 390, height: 390, right: -150, top: -90 },
  glowTwo: { width: 330, height: 330, left: -170, bottom: 90, opacity: 0.3 },
  horizon: {
    position: 'absolute', left: -60, right: -60, bottom: 190, height: 190,
    borderTopLeftRadius: 220, borderTopRightRadius: 220,
    backgroundColor: 'rgba(255,255,255,0.13)',
  },
  sun: {
    position: 'absolute', width: 92, height: 92, borderRadius: 46,
    right: 42, top: 118, backgroundColor: 'rgba(255,255,255,0.24)',
  },
  photoIndicators: {
    position: 'absolute', top: 76, left: 22, right: 22, zIndex: 5,
    flexDirection: 'row', gap: 6,
  },
  photoIndicator: { flex: 1, height: 4, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.38)' },
  photoIndicatorActive: { backgroundColor: theme.colors.white },
  photoZone: { position: 'absolute', top: 92, bottom: 250, width: '42%', zIndex: 4 },
  photoZoneLeft: { left: 0 },
  photoZoneRight: { right: 0 },
  stamp: {
    position: 'absolute', top: 126, zIndex: 6, borderWidth: 3, borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 6, backgroundColor: panelBackground,
  },
  likeStamp: { left: 24, borderColor: '#4ade80', transform: [{ rotate: '-12deg' }] },
  passStamp: { right: 24, borderColor: '#fb7185', transform: [{ rotate: '12deg' }] },
  stampText: { color: theme.colors.white, fontSize: 20, fontWeight: '900', letterSpacing: 1 },
  avatarWrap: {
    position: 'absolute', top: 132, left: 0, right: 0, zIndex: 3,
    alignItems: 'center',
  },
  avatarRing: {
    width: 188, height: 188, borderRadius: 94, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.72)',
  },
  initials: { color: theme.colors.white, fontSize: 76, fontWeight: '900' },
  photoImage:{position:'absolute',top:0,left:0,right:0,bottom:0,width:'100%',height:'100%'},
  panelLabel: {
    marginTop: 14, color: theme.colors.text, fontWeight: '800',
    backgroundColor: panelBackground, borderRadius: 999,
    paddingHorizontal: 13, paddingVertical: 7, overflow: 'hidden',
  },
  compatibility: {
    position: 'absolute', right: 18, top: 96, zIndex: 6,
    backgroundColor: panelBackground, borderRadius: 999,
    paddingHorizontal: 12, paddingVertical: 7,
  },
  compatibilityText: { color: theme.colors.text, fontWeight: '800', fontSize: 12 },
  info: {
    position: 'absolute', left: 16, right: 16, bottom: 16, zIndex: 5,
    paddingHorizontal: 20, paddingTop: 18, paddingBottom: 92,
    borderRadius: 24, borderWidth: 1, borderColor: theme.colors.border,
    backgroundColor: panelBackground,
  },
  proximityBadge: {
    alignSelf: 'flex-start', backgroundColor: theme.colors.text, borderRadius: 999,
    paddingHorizontal: 14, paddingVertical: 7, marginBottom: 12,
  },
  proximityText: { color: theme.colors.background, fontWeight: '900' },
  name: { color: theme.colors.text, fontSize: 40, lineHeight: 44, fontWeight: '900' },
  distance: { color: theme.colors.text, fontSize: 17, fontWeight: '700', marginTop: 5 },
  meta: { color: theme.colors.muted, marginTop: 5, fontSize: 14 },
  bio: { color: theme.colors.text, fontSize: 15, lineHeight: 21, marginTop: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 12 },
  chip: {
    color: theme.colors.text, backgroundColor: chipBackground,
    borderWidth: 1, borderColor: theme.colors.border, borderRadius: 999,
    paddingHorizontal: 11, paddingVertical: 6, overflow: 'hidden', fontWeight: '700', fontSize: 12,
  },
  prompt: { color: theme.colors.text, fontStyle: 'italic', lineHeight: 20, marginTop: 11 },
  detailsHint: { color: theme.colors.muted, fontSize: 12, fontWeight: '800', marginTop: 10 },
  detailsButton: {
    position: 'absolute', right: 20, top: 142, zIndex: 7,
    width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center',
    backgroundColor: panelBackground, borderWidth: 1, borderColor: theme.colors.border,
  },
  detailsButtonText: { color: theme.colors.text, fontSize: 27, fontWeight: '900' },
  });
}
