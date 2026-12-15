import type { Session, User } from '@supabase/supabase-js';

import { getBackendMode, isSupabaseConfigured, requireSupabase } from '../lib/supabase';
import { currentUserMock } from '../data/mock';
import { assertNoError, ServiceError } from './errors';

export interface AuthResult {
  source: 'mock' | 'supabase';
  user: Pick<User, 'id' | 'email'> | { id: string; email: string };
  session: Session | null;
  needsEmailConfirmation: boolean;
}

const mockUser = { id: currentUserMock.id, email: 'demo@vinculo.local' };

function normalizeEmail(email: string): string {
  const normalized = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    throw new ServiceError('Informe um e-mail válido.', 'invalid_email');
  }
  return normalized;
}

function assertPassword(password: string): void {
  if (password.length < 8) {
    throw new ServiceError('A senha deve ter pelo menos 8 caracteres.', 'weak_password');
  }
}

export async function signUpWithEmail(email: string, password: string): Promise<AuthResult> {
  const normalizedEmail = normalizeEmail(email);
  assertPassword(password);

  if (!isSupabaseConfigured) {
    return { source: 'mock', user: mockUser, session: null, needsEmailConfirmation: false };
  }

  const supabase = requireSupabase();
  const { data, error } = await supabase.auth.signUp({
    email: normalizedEmail,
    password,
  });
  assertNoError(error, 'Não foi possível criar a conta.');
  if (!data.user) throw new ServiceError('Conta criada sem usuário retornado.', 'missing_user');

  return {
    source: 'supabase',
    user: data.user,
    session: data.session,
    needsEmailConfirmation: !data.session,
  };
}

export async function signInWithEmail(email: string, password: string): Promise<AuthResult> {
  const normalizedEmail = normalizeEmail(email);
  assertPassword(password);

  if (!isSupabaseConfigured) {
    return { source: 'mock', user: mockUser, session: null, needsEmailConfirmation: false };
  }

  const supabase = requireSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  });
  assertNoError(error, 'Não foi possível entrar.');
  if (!data.user) throw new ServiceError('Login sem usuário retornado.', 'missing_user');

  return {
    source: 'supabase',
    user: data.user,
    session: data.session,
    needsEmailConfirmation: false,
  };
}

export async function signOut(): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await requireSupabase().auth.signOut();
  assertNoError(error, 'Não foi possível sair.');
}

export async function getSession(): Promise<Session | null> {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await requireSupabase().auth.getSession();
  assertNoError(error, 'Não foi possível ler a sessão.');
  return data.session;
}

export async function getCurrentUserId(): Promise<string> {
  if (!isSupabaseConfigured) return mockUser.id;

  const { data, error } = await requireSupabase().auth.getUser();
  assertNoError(error, 'Não foi possível identificar o usuário.');
  if (!data.user) throw new ServiceError('Faça login para continuar.', 'auth_required');
  return data.user.id;
}

export function onAuthStateChange(
  callback: (event: string, session: Session | null) => void,
): () => void {
  if (!isSupabaseConfigured) {
    callback('MOCK_SESSION', null);
    return () => undefined;
  }

  const { data } = requireSupabase().auth.onAuthStateChange((event, session) => {
    callback(event, session);
  });
  return () => data.subscription.unsubscribe();
}

export { getBackendMode };
