import {
  AUTH_CODE_TTL_SECONDS,
  AUTH_MAX_CODE_ATTEMPTS,
  AUTH_RESEND_COOLDOWN_SECONDS,
  type AuthIdentifier,
  type AuthIntent,
} from '../domain/auth';
import { ServiceError } from './errors';

export interface MockAccount {
  id: string;
  method: AuthIdentifier['method'];
  identifier: string;
  displayName?: string;
  age?: number;
  createdAt: string;
  verifiedAt: string | null;
}

interface MockChallenge {
  identifier: AuthIdentifier;
  intent: AuthIntent;
  code: string;
  displayName?: string;
  age?: number;
  sentAtMs: number;
  expiresAtMs: number;
  attempts: number;
}

export interface MockCodeRequest {
  /** Somente no mock: nenhum e-mail/SMS real é enviado. */
  demoCode: string;
  expiresInSeconds: number;
  resendInSeconds: number;
}

const accounts = new Map<string, MockAccount>();
const challenges = new Map<string, MockChallenge>();
let accountSequence = 0;

function key(identifier: AuthIdentifier): string {
  return `${identifier.method}:${identifier.value}`;
}

function generateDemoCode(): string {
  // Código apenas demonstrativo do modo local; nunca é enviado para fora do app.
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function resetMockAuth(): void {
  accounts.clear();
  challenges.clear();
  accountSequence = 0;
}

export function requestMockAuthCode(
  identifier: AuthIdentifier,
  intent: AuthIntent,
  profile: { displayName?: string; age?: number } = {},
  nowMs = Date.now(),
): MockCodeRequest {
  const accountKey = key(identifier);
  const existingAccount = accounts.get(accountKey);
  const existingChallenge = challenges.get(accountKey);

  if (intent === 'sign-up' && existingAccount?.verifiedAt) {
    throw new ServiceError(
      identifier.method === 'email'
        ? 'Já existe uma conta com este e-mail. Use “Entrar” para receber um novo código.'
        : 'Já existe uma conta com este telefone. Use “Entrar” para receber um novo código.',
      'account_already_exists',
    );
  }
  if (intent === 'sign-in' && !existingAccount?.verifiedAt) {
    throw new ServiceError(
      identifier.method === 'email'
        ? 'Não encontramos uma conta com este e-mail. Confira o endereço ou crie uma conta.'
        : 'Não encontramos uma conta com este telefone. Confira o número ou crie uma conta.',
      'account_not_found',
    );
  }
  if (existingChallenge && nowMs - existingChallenge.sentAtMs < AUTH_RESEND_COOLDOWN_SECONDS * 1000) {
    const wait = Math.ceil(
      (AUTH_RESEND_COOLDOWN_SECONDS * 1000 - (nowMs - existingChallenge.sentAtMs)) / 1000,
    );
    throw new ServiceError(
      `Aguarde ${wait} segundo${wait === 1 ? '' : 's'} para pedir outro código.`,
      'resend_cooldown',
    );
  }

  const code = generateDemoCode();
  challenges.set(accountKey, {
    identifier,
    intent,
    code,
    displayName: profile.displayName,
    age: profile.age,
    sentAtMs: nowMs,
    expiresAtMs: nowMs + AUTH_CODE_TTL_SECONDS * 1000,
    attempts: 0,
  });

  return {
    demoCode: code,
    expiresInSeconds: AUTH_CODE_TTL_SECONDS,
    resendInSeconds: AUTH_RESEND_COOLDOWN_SECONDS,
  };
}

export function verifyMockAuthCode(
  identifier: AuthIdentifier,
  code: string,
  nowMs = Date.now(),
): MockAccount {
  const accountKey = key(identifier);
  const challenge = challenges.get(accountKey);
  if (!challenge) {
    throw new ServiceError('Peça um novo código para continuar.', 'code_not_requested');
  }
  if (nowMs > challenge.expiresAtMs) {
    challenges.delete(accountKey);
    throw new ServiceError('Este código expirou. Peça um novo código.', 'code_expired');
  }
  if (challenge.attempts >= AUTH_MAX_CODE_ATTEMPTS) {
    challenges.delete(accountKey);
    throw new ServiceError(
      'Muitas tentativas com código incorreto. Peça um novo código.',
      'too_many_code_attempts',
    );
  }
  if (code !== challenge.code) {
    challenge.attempts += 1;
    const remaining = AUTH_MAX_CODE_ATTEMPTS - challenge.attempts;
    if (remaining <= 0) challenges.delete(accountKey);
    throw new ServiceError(
      remaining > 0
        ? `Código incorreto. Confira e tente novamente (${remaining} tentativa${remaining === 1 ? '' : 's'} restante${remaining === 1 ? '' : 's'}).`
        : 'Muitas tentativas com código incorreto. Peça um novo código.',
      'invalid_code',
    );
  }

  challenges.delete(accountKey);
  const existing = accounts.get(accountKey);
  if (existing) {
    existing.verifiedAt = new Date(nowMs).toISOString();
    return existing;
  }

  accountSequence += 1;
  const account: MockAccount = {
    id: `mock-user-${accountSequence}`,
    method: identifier.method,
    identifier: identifier.value,
    displayName: challenge.displayName,
    age: challenge.age,
    createdAt: new Date(nowMs).toISOString(),
    verifiedAt: new Date(nowMs).toISOString(),
  };
  accounts.set(accountKey, account);
  return account;
}

export function getMockAccount(identifier: AuthIdentifier): MockAccount | null {
  return accounts.get(key(identifier)) ?? null;
}


/** Restaura conta demonstrativa salva no aparelho após reiniciar o app. */
export function restoreMockAccount(
  identifier: AuthIdentifier,
  profile: { displayName?: string; age?: number } = {},
  nowMs = Date.now(),
): MockAccount {
  const accountKey = key(identifier);
  const existing = accounts.get(accountKey);
  if (existing) {
    existing.verifiedAt = existing.verifiedAt ?? new Date(nowMs).toISOString();
    return existing;
  }
  accountSequence += 1;
  const account: MockAccount = {
    id: `mock-user-${accountSequence}`,
    method: identifier.method,
    identifier: identifier.value,
    displayName: profile.displayName,
    age: profile.age,
    createdAt: new Date(nowMs).toISOString(),
    verifiedAt: new Date(nowMs).toISOString(),
  };
  accounts.set(accountKey, account);
  return account;
}
