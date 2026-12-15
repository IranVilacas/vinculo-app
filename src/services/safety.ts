import type { ReportBlock } from '../domain/types';
import { isSupabaseConfigured, requireSupabase } from '../lib/supabase';
import { getCurrentUserId } from './auth';
import { assertNoError, requireData, ServiceError } from './errors';
import { mockState } from './mockState';

export async function listBlockedProfileIds(): Promise<string[]> {
  if (!isSupabaseConfigured) {
    return mockState.reportsBlocks
      .filter((item) => item.kind === 'block')
      .map((item) => item.profileId);
  }

  const { data, error } = await requireSupabase().from('blocks').select('blocked_id');
  assertNoError(error, 'Não foi possível carregar bloqueios.');
  return (data ?? []).map((row) => row.blocked_id);
}

export async function blockProfile(profileId: string): Promise<void> {
  if (!isSupabaseConfigured) {
    if (!mockState.reportsBlocks.some((item) => item.kind === 'block' && item.profileId === profileId)) {
      mockState.reportsBlocks = [
        ...mockState.reportsBlocks,
        {
          id: `${Date.now()}-block`,
          profileId,
          kind: 'block',
          reason: 'Bloqueio solicitado pelo usuário',
          createdAt: new Date().toISOString(),
        },
      ];
    }
    return;
  }

  const userId = await getCurrentUserId();
  if (userId === profileId) throw new ServiceError('Você não pode bloquear a si mesmo.', 'invalid_block');

  const { error } = await requireSupabase()
    .from('blocks')
    .upsert(
      { blocker_id: userId, blocked_id: profileId },
      { onConflict: 'blocker_id,blocked_id', ignoreDuplicates: true },
    );
  assertNoError(error, 'Não foi possível bloquear este perfil.');
}

export async function unblockProfile(profileId: string): Promise<void> {
  if (!isSupabaseConfigured) {
    mockState.reportsBlocks = mockState.reportsBlocks.filter(
      (item) => !(item.kind === 'block' && item.profileId === profileId),
    );
    return;
  }

  const userId = await getCurrentUserId();
  const { error } = await requireSupabase()
    .from('blocks')
    .delete()
    .eq('blocker_id', userId)
    .eq('blocked_id', profileId);
  assertNoError(error, 'Não foi possível desbloquear este perfil.');
}

export async function reportProfile(
  profileId: string,
  reason: string,
  details = '',
): Promise<ReportBlock> {
  const cleanReason = reason.trim();
  if (cleanReason.length < 3) {
    throw new ServiceError('Informe o motivo da denúncia.', 'invalid_report_reason');
  }

  if (!isSupabaseConfigured) {
    const report: ReportBlock = {
      id: `${Date.now()}-report`,
      profileId,
      kind: 'report',
      reason: cleanReason,
      createdAt: new Date().toISOString(),
    };
    mockState.reportsBlocks = [...mockState.reportsBlocks, report];
    return report;
  }

  const userId = await getCurrentUserId();
  if (userId === profileId) throw new ServiceError('Você não pode denunciar a si mesmo.', 'invalid_report');

  const { data, error } = await requireSupabase()
    .from('reports')
    .insert({
      reporter_id: userId,
      reported_user_id: profileId,
      reason: cleanReason,
      details: details.trim().slice(0, 2000),
    })
    .select('*')
    .single();
  const report = requireData(data, error, 'Não foi possível registrar a denúncia.');

  return {
    id: report.id,
    profileId: report.reported_user_id,
    kind: 'report',
    reason: report.reason,
    createdAt: report.created_at,
  };
}
