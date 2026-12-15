import type { PlanId, Subscription } from '../domain/types';
import { isSupabaseConfigured, requireSupabase } from '../lib/supabase';
import { getCurrentUserId } from './auth';
import { assertNoError, ServiceError } from './errors';
import { subscriptionRowToSubscription } from './mappers';
import { mockState } from './mockState';

export async function getOwnSubscription(): Promise<Subscription> {
  if (!isSupabaseConfigured) return { ...mockState.subscription };

  const userId = await getCurrentUserId();
  const { data, error } = await requireSupabase()
    .from('subscriptions')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  assertNoError(error, 'Não foi possível carregar sua assinatura.');
  return subscriptionRowToSubscription(data);
}

/**
 * Ativa Premium apenas no mock. Com Supabase, o cliente nunca escreve em
 * subscriptions: a loja oficial cobra e um webhook/função de servidor valida
 * o recibo antes de ativar o plano.
 */
export async function activatePremiumDemo(plan: Exclude<PlanId, 'free'>): Promise<Subscription> {
  if (isSupabaseConfigured) {
    throw new ServiceError(
      'Premium real deve ser comprado na loja oficial e validado no servidor.',
      'store_validation_required',
    );
  }

  mockState.subscription = {
    plan,
    active: true,
    startedAt: new Date().toISOString(),
    simulated: true,
  };
  return { ...mockState.subscription };
}

export async function cancelPremiumDemo(): Promise<Subscription> {
  if (isSupabaseConfigured) {
    throw new ServiceError(
      'Gerencie ou cancele a assinatura na loja oficial onde ela foi comprada.',
      'store_management_required',
    );
  }

  mockState.subscription = { plan: 'free', active: false, simulated: true };
  return { ...mockState.subscription };
}
