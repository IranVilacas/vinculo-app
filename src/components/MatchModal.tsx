import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { initials } from '../domain/logic';
import type { Profile } from '../domain/types';
import { darkTheme, type AppTheme } from '../theme';

interface Props {
  profile: Profile | null;
  onClose: () => void;
  onChat: () => void;
  theme?: AppTheme;
}

export function MatchModal({ profile, onClose, onChat, theme = darkTheme }: Props) {
  const styles = createStyles(theme);
  return (
    <Modal visible={Boolean(profile)} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.heart}>♥</Text>
          <Text style={styles.title}>É um match!</Text>
          {profile ? (
            <>
              <View style={[styles.avatar, { backgroundColor: profile.gradient[0] }]}>
                <Text style={styles.initials}>{initials(profile.name)}</Text>
              </View>
              <Text style={styles.text}>
                Você e {profile.name} curtiram um ao outro. Comece com respeito e uma conversa de
                verdade.
              </Text>
            </>
          ) : null}
          <Pressable style={styles.primary} onPress={onChat}>
            <Text style={styles.primaryText}>Conversar agora</Text>
          </Pressable>
          <Pressable style={styles.secondary} onPress={onClose}>
            <Text style={styles.secondaryText}>Continuar descobrindo</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function createStyles(theme: AppTheme) {
  return StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.72)', alignItems: 'center', justifyContent: 'center', padding: 22 },
  card: { width: '100%', backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border, borderRadius: 30, padding: 24, alignItems: 'center' },
  heart: { color: theme.colors.primary, fontSize: 44 },
  title: { fontSize: 32, fontWeight: '900', color: theme.colors.text },
  avatar: { width: 112, height: 112, borderRadius: 56, alignItems: 'center', justifyContent: 'center', marginVertical: 18 },
  initials: { color: theme.colors.white, fontSize: 42, fontWeight: '800' },
  text: { color: theme.colors.muted, textAlign: 'center', lineHeight: 21 },
  primary: { backgroundColor: theme.colors.primary, borderRadius: 999, paddingHorizontal: 24, paddingVertical: 14, marginTop: 20, width: '100%', alignItems: 'center' },
  primaryText: { color: theme.colors.white, fontWeight: '800' },
  secondary: { padding: 14 },
  secondaryText: { color: theme.colors.muted, fontWeight: '700' },
  });
}
