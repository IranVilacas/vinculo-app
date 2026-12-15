import React, { useRef } from 'react';
import { Animated, PanResponder, StyleSheet, Text, View } from 'react-native';
import { compatibility, initials } from '../domain/logic';
import type { Profile, SwipeAction } from '../domain/types';
import { theme } from '../theme';

interface Props {
  profile: Profile;
  currentInterests: string[];
  onSwipe: (action: SwipeAction) => void;
}

export function ProfileCard({ profile, currentInterests, onSwipe }: Props) {
  const pan = useRef(new Animated.ValueXY()).current;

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
    outputRange: ['-8deg', '0deg', '8deg'],
  });

  return (
    <Animated.View
      {...responder.panHandlers}
      style={[styles.card, { transform: [{ translateX: pan.x }, { translateY: pan.y }, { rotate }] }]}
    >
      <View style={[styles.avatar, { backgroundColor: profile.gradient[0] }]}>
        <Text style={styles.initials}>{initials(profile.name)}</Text>
        <View style={styles.compatibility}>
          <Text style={styles.compatibilityText}>
            {compatibility(currentInterests, profile)}% compatível
          </Text>
        </View>
      </View>

      <Text style={styles.name}>
        {profile.name}, {profile.age} {profile.verifiedConcept ? '✓' : ''}
      </Text>
      <Text style={styles.meta}>
        {profile.occupation} · {profile.location.city}, {profile.location.state} ·{' '}
        {profile.location.country}
      </Text>
      <Text style={styles.distance}>a aproximadamente {profile.distanceKm} km</Text>
      <Text style={styles.bio}>{profile.bio}</Text>

      <View style={styles.chips}>
        {profile.interests.map((interest) => (
          <Text key={interest} style={styles.chip}>{interest}</Text>
        ))}
      </View>

      <View style={styles.prompt}>
        <Text style={styles.promptText}>{profile.prompts[0]}</Text>
      </View>
      <Text style={styles.hint}>Arraste para a direita para curtir ou para a esquerda para passar.</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: 32,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  avatar: {
    height: 280,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  initials: { color: theme.colors.white, fontSize: 92, fontWeight: '800' },
  compatibility: {
    position: 'absolute',
    right: 14,
    top: 14,
    backgroundColor: 'rgba(15,23,42,0.82)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  compatibilityText: { color: theme.colors.white, fontWeight: '700' },
  name: { fontSize: 30, fontWeight: '800', color: theme.colors.text },
  meta: { color: theme.colors.muted, marginTop: 4, fontSize: 15 },
  distance: { color: theme.colors.teal, fontWeight: '700', marginTop: 4 },
  bio: { color: theme.colors.text, fontSize: 16, lineHeight: 23, marginTop: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
  chip: {
    backgroundColor: theme.colors.surfaceMuted,
    color: theme.colors.text,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    overflow: 'hidden',
    fontWeight: '600',
  },
  prompt: {
    backgroundColor: '#fff1f2',
    borderRadius: 18,
    padding: 14,
    marginTop: 16,
  },
  promptText: { color: theme.colors.primaryDark, fontWeight: '600', lineHeight: 21 },
  hint: { color: theme.colors.muted, textAlign: 'center', marginTop: 14, fontSize: 12 },
});
