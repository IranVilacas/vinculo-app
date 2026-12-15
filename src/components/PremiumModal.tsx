import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { PREMIUM_PLANS } from '../domain/logic';
import type { PlanId } from '../domain/types';
import { theme } from '../theme';

interface Props {
  visible: boolean;
  onClose: () => void;
  onSubscribe: (plan: Exclude<PlanId, 'free'>) => void;
}

export function PremiumModal({ visible, onClose, onSubscribe }: Props) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.title}>Vínculo Premium</Text>
          <Text style={styles.subtitle}>
            Curtidas ilimitadas e mudança de cidade, estado e país para descobrir pessoas no mundo
            todo. Assinatura apenas simulada neste MVP.
          </Text>

          {PREMIUM_PLANS.map((plan) => (
            <Pressable key={plan.id} style={styles.plan} onPress={() => onSubscribe(plan.id)}>
              <View>
                <Text style={styles.planLabel}>{plan.label}</Text>
                <Text style={styles.planPeriod}>{plan.period}</Text>
              </View>
              <View style={styles.priceBox}>
                <Text style={styles.price}>{plan.price}</Text>
                <Text style={styles.badge}>{plan.badge}</Text>
              </View>
            </Pressable>
          ))}

          <Pressable style={styles.close} onPress={onClose}>
            <Text style={styles.closeText}>Agora não</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.62)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: theme.colors.surface, borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 24 },
  title: { fontSize: 28, fontWeight: '800', color: theme.colors.text },
  subtitle: { color: theme.colors.muted, lineHeight: 21, marginVertical: 10 },
  plan: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 20,
    padding: 16,
    marginTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  planLabel: { fontSize: 18, fontWeight: '800', color: theme.colors.text },
  planPeriod: { color: theme.colors.muted, marginTop: 3 },
  priceBox: { alignItems: 'flex-end' },
  price: { fontSize: 20, fontWeight: '800', color: theme.colors.primary },
  badge: { color: theme.colors.teal, fontWeight: '700', marginTop: 3 },
  close: { alignItems: 'center', padding: 16 },
  closeText: { color: theme.colors.muted, fontWeight: '700' },
});
