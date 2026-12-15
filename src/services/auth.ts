import type { Session, User } from '@supabase/supabase-js';

import {
  AUTH_RESEND_COOLDOWN_SECONDS,
  AuthValidationError,
  normalizeAuthCode,
  parseAuthIdentifier,
  type AuthIdentifier,
  type AuthIntent,
  type AuthMethod,
} from '../domain/auth';
import { currentUserMock } from '../data/mock';
import { getBackendMode, isSupabaseConfigured, requireSupabase } from '../lib/supabase';
import { assertNoError, ServiceError, toServiceError } from './errors';
import { requestMockAuthCode, restoreMockAccount, verifyMockAuthCode } from './mockAuth';

export type { AuthIdentifier, AuthIntent, AuthMethod };

export interface AuthUserSummary {
  id: string;
  email: string | null;
  phone: string | null;
  emailConfirmed: boolean;
  phoneConfirmed: boolean;
  displayName?: string;
  age?: number;
}

export interface AuthResult {
  source: 'mock' | 'supabase';
  user: AuthUserSummary;
  session: Session | null;
  needsEmailConfirmation: boolean;
  needsPhoneConfirmation: boolean;
  method?: AuthMethod;
}

export interface AuthCodeRequestResult {
  source: 'mock' | 'supabase';
  identifier: AuthIdentifier;
  intent: AuthIntent;
  resendInSeconds: number;
  /** Somente no mock local; no Supabase real o código vai por e-mail/SMS. */
  demoCode?: string;
}

export interface AuthProfileInput {
  displayName?: string;
  age?: number;
}

export const AUTH_EMAIL_REDIRECT_URL = 'vinculo://auth/callback';

const mockUser: AuthUserSummary = {
  id: currentUserMock.id,
  email: 'demo@vinculo.local',
  phone: null,
  emailConfirmed: true,
  phoneConfirmed: false,
};

let mockSessionUser: AuthUserSummary | null = null;

function validationToServiceError(error: unknown): never {
  if (error instanceof AuthValidationError) throw new ServiceError(error.message, error.code);
  throw error;
}

export function parseIdentifier(method: AuthMethod, input: string): AuthIdentifier {
  try {
    return parseAuthIdentifier(method, input);
  } catch (error) {
    return validationToServiceError(error);
  }
}

function summarizeUser(user: User): AuthUserSummary {
  const metadata = user.user_metadata ?? {};
  const displayName =
    typeof metadata.display_name === 'string' ? metadata.display_name.trim() : '';
  const age = Number(metadata.age);
  return {
    id: user.id,
    email: user.email ?? null,
    phone: user.phone ? `+${user.phone.replace(/\D/g, '')}` : null,
    emailConfirmed: Boolean(user.email_confirmed_at),
    phoneConfirmed: Boolean(user.phone_confirmed_at),
    ...(displayName ? { displayName } : {}),
    ...(Number.isInteger(age) && age >= 18 && age <= 120 ? { age } : {}),
  };
}

function assertPassword(password: string): void {
  if (password.length < 8) {
    throw new ServiceError('A senha deve ter pelo menos 8 caracteres.', 'weak_password');
  }
}

/**
 * Pede código por e-mail ou SMS.
 * sign-up cria se não existir (identificador único no Supabase, sem duplicar);
 * sign-in usa shouldCreateUser=false para não criar conta sem querer.
 * No mock, duplicidade/conta inexistente são recusadas e nada é enviado de verdade.
 */
export async function requestAuthCode(
  method: AuthMethod,
  input: string,
  intent: AuthIntent,
  profile: AuthProfileInput = {},
): Promise<AuthCodeRequestResult> {
  const identifier = parseIdentifier(method, input);

  if (!isSupabaseConfigured) {
    const mock = requestMockAuthCode(identifier, intent, profile);
    return { source: 'mock', identifier, intent, resendInSeconds: mock.resendInSeconds, demoCode: mock.demoCode };
  }

  const supabase = requireSupabase();
  const metadata =
    intent === 'sign-up'
      ? {
          ...(profile.displayName ? { display_name: profile.displayName } : {}),
          ...(profile.age ? { age: profile.age } : {}),
        }
      : undefined;

  const { error } =
    method === 'email'
      ? await supabase.auth.signInWithOtp({
          email: identifier.value,
          options: {
            shouldCreateUser: intent === 'sign-up',
            emailRedirectTo: AUTH_EMAIL_REDIRECT_URL,
            ...(metadata ? { data: metadata } : {}),
          },
        })
      : await supabase.auth.signInWithOtp({
          phone: identifier.value,
          options: {
            shouldCreateUser: intent === 'sign-up',
            channel: 'sms',
            ...(metadata ? { data: metadata } : {}),
          },
        });

  if (error) {
    throw toServiceError(
      error,
      method === 'email'
        ? 'Não foi possível enviar o código para seu e-mail. Tente novamente.'
        : 'Não foi possível enviar o código por SMS. Confira o número e tente novamente.',
    );
  }

  return { source: 'supabase', identifier, intent, resendInSeconds: AUTH_RESEND_COOLDOWN_SECONDS };
}

export async function resendAuthCode(
  identifier: AuthIdentifier,
  intent: AuthIntent,
  profile: AuthProfileInput = {},
): Promise<AuthCodeRequestResult> {
  return requestAuthCode(identifier.method, identifier.value, intent, profile);
}

export async function verifyAuthCode(identifier: AuthIdentifier, rawCode: string): Promise<AuthResult> {
  let code: string;
  try {
    code = normalizeAuthCode(rawCode);
  } catch (error) {
    return validationToServiceError(error);
  }

  if (!isSupabaseConfigured) {
    const account = verifyMockAuthCode(identifier, code);
    const user: AuthUserSummary = {
      id: account.id,
      email: account.method === 'email' ? account.identifier : null,
      phone: account.method === 'phone' ? account.identifier : null,
      emailConfirmed: account.method === 'email',
      phoneConfirmed: account.method === 'phone',
    };
    mockSessionUser = user;
    return {
      source: 'mock',
      user,
      session: null,
      needsEmailConfirmation: false,
      needsPhoneConfirmation: false,
      method: identifier.method,
    };
  }

  const supabase = requireSupabase();
  const { data, error } =
    identifier.method === 'email'
      ? await supabase.auth.verifyOtp({ email: identifier.value, token: code, type: 'email' })
      : await supabase.auth.verifyOtp({ phone: identifier.value, token: code, type: 'sms' });

  if (error) {
    throw toServiceError(error, 'Código incorreto ou expirado. Confira o código mais recente ou peça outro.');
  }
  if (!data.user || !data.session) {
    throw new ServiceError('Não foi possível confirmar o código. Peça um novo código e tente novamente.', 'missing_session');
  }

  return {
    source: 'supabase',
    user: summarizeUser(data.user),
    session: data.session,
    needsEmailConfirmation: false,
    needsPhoneConfirmation: false,
    method: identifier.method,
  };
}

/** Retorno do link de confirmação por e-mail (vinculo://auth/callback). */
export async function handleAuthCallbackUrl(url: string): Promise<AuthResult | null> {
  if (!url.startsWith(AUTH_EMAIL_REDIRECT_URL) || !isSupabaseConfigured) return null;

  const supabase = requireSupabase();
  const parsed = new URL(url);
  const fragment = new URLSearchParams(parsed.hash.replace(/^#/, ''));
  const tokenHash = parsed.searchParams.get('token_hash') ?? fragment.get('token_hash');
  const accessToken = fragment.get('access_token') ?? parsed.searchParams.get('access_token');
  const refreshToken = fragment.get('refresh_token') ?? parsed.searchParams.get('refresh_token');
  const errorDescription = parsed.searchParams.get('error_description') ?? fragment.get('error_description');

  if (errorDescription) {
    throw toServiceError(new Error(errorDescription), 'O link de confirmação expirou ou já foi usado. Peça um novo código no app.');
  }

  if (tokenHash) {
    const { data, error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'email' });
    if (error) throw toServiceError(error, 'O link de confirmação expirou ou já foi usado. Peça um novo código no app.');
    if (!data.user || !data.session) throw new ServiceError('Não foi possível confirmar o e-mail pelo link.', 'missing_session');
    return {
      source: 'supabase',
      user: summarizeUser(data.user),
      session: data.session,
      needsEmailConfirmation: false,
      needsPhoneConfirmation: false,
      method: 'email',
    };
  }

  if (accessToken && refreshToken) {
    const { data, error } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
    if (error) throw toServiceError(error, 'O link de confirmação expirou ou já foi usado. Peça um novo código no app.');
    if (!data.user || !data.session) throw new ServiceError('Não foi possível confirmar o e-mail pelo link.', 'missing_session');
    return {
      source: 'supabase',
      user: summarizeUser(data.user),
      session: data.session,
      needsEmailConfirmation: false,
      needsPhoneConfirmation: false,
      method: 'email',
    };
  }

  return null;
}

export async function signUpWithEmail(email: string, password: string): Promise<AuthResult> {
  const identifier = parseIdentifier('email', email);
  assertPassword(password);

  if (!isSupabaseConfigured) {
    mockSessionUser = { ...mockUser, email: identifier.value };
    return { source: 'mock', user: mockSessionUser, session: null, needsEmailConfirmation: false, needsPhoneConfirmation: false, method: 'email' };
  }

  const { data, error } = await requireSupabase().auth.signUp({
    email: identifier.value,
    password,
    options: { emailRedirectTo: AUTH_EMAIL_REDIRECT_URL },
  });
  assertNoError(error, 'Não foi possível criar a conta. Tente novamente.');
  if (!data.user) throw new ServiceError('Não foi possível criar a conta. Tente novamente.', 'missing_user');
  if (Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw new ServiceError('Já existe uma conta com este e-mail. Use “Entrar” para receber um novo código.', 'account_already_exists');
  }

  return {
    source: 'supabase',
    user: summarizeUser(data.user),
    session: data.session,
    needsEmailConfirmation: !data.session,
    needsPhoneConfirmation: false,
    method: 'email',
  };
}

export async function signInWithEmail(email: string, password: string): Promise<AuthResult> {
  const identifier = parseIdentifier('email', email);
  assertPassword(password);

  if (!isSupabaseConfigured) {
    mockSessionUser = { ...mockUser, email: identifier.value };
    return { source: 'mock', user: mockSessionUser, session: null, needsEmailConfirmation: false, needsPhoneConfirmation: false, method: 'email' };
  }

  const { data, error } = await requireSupabase().auth.signInWithPassword({ email: identifier.value, password });
  assertNoError(error, 'Não foi possível entrar. Confira seus dados e tente novamente.');
  if (!data.user) throw new ServiceError('Não foi possível entrar. Tente novamente.', 'missing_user');

  return {
    source: 'supabase',
    user: summarizeUser(data.user),
    session: data.session,
    needsEmailConfirmation: false,
    needsPhoneConfirmation: false,
    method: 'email',
  };
}

export function restoreMockSession(
  identifier: AuthIdentifier,
  profile: AuthProfileInput = {},
): AuthResult {
  const account = restoreMockAccount(identifier, profile);
  const user: AuthUserSummary = {
    id: account.id,
    email: account.method === 'email' ? account.identifier : null,
    phone: account.method === 'phone' ? account.identifier : null,
    emailConfirmed: account.method === 'email',
    phoneConfirmed: account.method === 'phone',
  };
  mockSessionUser = user;
  return {
    source: 'mock',
    user,
    session: null,
    needsEmailConfirmation: false,
    needsPhoneConfirmation: false,
    method: identifier.method,
  };
}

export async function signOut(): Promise<void> {
  mockSessionUser = null;
  if (!isSupabaseConfigured) return;
  const { error } = await requireSupabase().auth.signOut();
  assertNoError(error, 'Não foi possível sair. Tente novamente.');
}

export async function getSession(): Promise<Session | null> {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await requireSupabase().auth.getSession();
  assertNoError(error, 'Não foi possível ler sua sessão. Entre novamente.');
  return data.session;
}

export async function getCurrentAuthUser(): Promise<AuthUserSummary | null> {
  if (!isSupabaseConfigured) return mockSessionUser;
  const { data, error } = await requireSupabase().auth.getUser();
  if (error || !data.user) return null;
  return summarizeUser(data.user);
}

export async function getCurrentUserId(): Promise<string> {
  if (!isSupabaseConfigured) return mockSessionUser?.id ?? mockUser.id;
  const { data, error } = await requireSupabase().auth.getUser();
  assertNoError(error, 'Não foi possível identificar sua conta. Entre novamente.');
  if (!data.user) throw new ServiceError('Faça login para continuar.', 'auth_required');
  return data.user.id;
}

export function onAuthStateChange(callback: (event: string, session: Session | null) => void): () => void {
  if (!isSupabaseConfigured) {
    callback('MOCK_SESSION', null);
    return () => undefined;
  }
  const { data } = requireSupabase().auth.onAuthStateChange((event, session) => callback(event, session));
  return () => data.subscription.unsubscribe();
}

export { getBackendMode };
