export type AuthMethod = 'email' | 'phone';
export type AuthIntent = 'sign-in' | 'sign-up';

export interface AuthIdentifier {
  method: AuthMethod;
  /** Valor normalizado: e-mail minúsculo ou telefone E.164 (+5511999999999). */
  value: string;
  /** Valor seguro para mostrar na interface, sem expor o identificador inteiro. */
  masked: string;
}

export const AUTH_CODE_LENGTH = 6;
export const AUTH_RESEND_COOLDOWN_SECONDS = 60;
export const AUTH_CODE_TTL_SECONDS = 10 * 60;
export const AUTH_MAX_CODE_ATTEMPTS = 5;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// DDDs brasileiros válidos (sem 20, 23, 25, 26, 29, 30, 36, 39, 40, 50, 52, 56-60, 70, 72, 76, 78, 80, 90).
const BRAZIL_AREA_CODES = new Set([
  11, 12, 13, 14, 15, 16, 17, 18, 19,
  21, 22, 24, 27, 28,
  31, 32, 33, 34, 35, 37, 38,
  41, 42, 43, 44, 45, 46, 47, 48, 49,
  51, 53, 54, 55,
  61, 62, 63, 64, 65, 66, 67, 68, 69,
  71, 73, 74, 75, 77, 79,
  81, 82, 83, 84, 85, 86, 87, 88, 89,
  91, 92, 93, 94, 95, 96, 97, 98, 99,
]);

export class AuthValidationError extends Error {
  readonly code: string;

  constructor(message: string, code: string) {
    super(message);
    this.name = 'AuthValidationError';
    this.code = code;
  }
}

export function normalizeEmail(input: string): string {
  const email = input.trim().toLowerCase();
  if (!email) {
    throw new AuthValidationError('Informe seu e-mail.', 'email_required');
  }
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    throw new AuthValidationError('Informe um e-mail válido, como nome@exemplo.com.', 'invalid_email');
  }
  const [localPart] = email.split('@');
  if (!localPart || localPart.startsWith('.') || localPart.endsWith('.') || localPart.includes('..')) {
    throw new AuthValidationError('Informe um e-mail válido, como nome@exemplo.com.', 'invalid_email');
  }
  return email;
}

function assertBrazilianNationalNumber(national: string): void {
  // Celular BR: DDD (2) + 9 + 8 dígitos = 11. Fixo não recebe SMS e é recusado.
  if (!/^\d{11}$/.test(national)) {
    throw new AuthValidationError(
      'Informe um celular brasileiro com DDD, como (22) 99999-0000.',
      'invalid_phone',
    );
  }
  const areaCode = Number(national.slice(0, 2));
  if (!BRAZIL_AREA_CODES.has(areaCode) || national[2] !== '9') {
    throw new AuthValidationError(
      'Confira o DDD e o número: o celular brasileiro precisa começar com 9 depois do DDD.',
      'invalid_phone',
    );
  }
}

/**
 * Normaliza telefone para E.164.
 * Aceita BR com ou sem +55/0 de tronco e internacional com + e código do país.
 */
export function normalizePhone(input: string): string {
  const raw = input.trim();
  if (!raw) {
    throw new AuthValidationError('Informe seu número de telefone.', 'phone_required');
  }
  if (/[a-zA-Z]/.test(raw)) {
    throw new AuthValidationError('O telefone deve conter apenas números, espaços e o sinal +.', 'invalid_phone');
  }

  const hasPlus = raw.startsWith('+');
  let digits = raw.replace(/\D/g, '');
  if (!digits) {
    throw new AuthValidationError('Informe seu número de telefone.', 'phone_required');
  }

  // 00 é prefixo internacional discado em vários países.
  if (!hasPlus && digits.startsWith('00')) {
    digits = digits.slice(2);
    return normalizeInternationalDigits(digits);
  }

  if (hasPlus) {
    if (digits.startsWith('55')) {
      assertBrazilianNationalNumber(digits.slice(2));
      return `+${digits}`;
    }
    return normalizeInternationalDigits(digits);
  }

  // Sem +: assume Brasil. Remove 0 de tronco (ex.: 022 99999-0000).
  if (digits.startsWith('0')) digits = digits.slice(1);
  if (digits.startsWith('55') && digits.length === 13) {
    assertBrazilianNationalNumber(digits.slice(2));
    return `+${digits}`;
  }
  assertBrazilianNationalNumber(digits);
  return `+55${digits}`;
}

function normalizeInternationalDigits(digits: string): string {
  // E.164: código do país (1-3 dígitos, nunca começa com 0) + número, total 8-15.
  if (!/^[1-9]\d{7,14}$/.test(digits)) {
    throw new AuthValidationError(
      'Informe o telefone com código do país, como +351 912 345 678.',
      'invalid_phone',
    );
  }
  return `+${digits}`;
}

export function maskEmail(email: string): string {
  const [localPart, domain] = email.split('@');
  if (!localPart || !domain) return 'seu e-mail';
  const visible = localPart.slice(0, Math.min(2, localPart.length));
  return `${visible}${'•'.repeat(Math.max(2, localPart.length - visible.length))}@${domain}`;
}

export function maskPhone(phoneE164: string): string {
  const digits = phoneE164.replace(/\D/g, '');
  if (digits.length < 6) return 'seu telefone';
  return `+${digits.slice(0, digits.length - 6).replace(/\d/g, '•')}•••-${digits.slice(-4)}`;
}

export function parseAuthIdentifier(method: AuthMethod, input: string): AuthIdentifier {
  if (method === 'email') {
    const value = normalizeEmail(input);
    return { method, value, masked: maskEmail(value) };
  }
  const value = normalizePhone(input);
  return { method, value, masked: maskPhone(value) };
}

/** Formata enquanto digita: BR vira (22) 99999-0000; com + mantém internacional agrupado. */
export function formatPhoneInput(input: string): string {
  const trimmed = input.trimStart();
  const digits = trimmed.replace(/\D/g, '').slice(0, 15);
  if (trimmed.startsWith('+')) {
    if (digits.startsWith('55') && digits.length > 2) {
      const national = digits.slice(2, 13);
      return `+55 ${formatBrazilianNational(national)}`.trimEnd();
    }
    return `+${digits.replace(/(\d{3})(?=\d)/g, '$1 ')}`;
  }
  const national = digits.startsWith('55') && digits.length > 11 ? digits.slice(2, 13) : digits.slice(0, 11);
  return formatBrazilianNational(national);
}

function formatBrazilianNational(digits: string): string {
  if (digits.length <= 2) return digits ? `(${digits}` : '';
  const areaCode = digits.slice(0, 2);
  const rest = digits.slice(2);
  if (rest.length <= 5) return `(${areaCode}) ${rest}`;
  return `(${areaCode}) ${rest.slice(0, 5)}-${rest.slice(5, 9)}`;
}

export function normalizeAuthCode(input: string): string {
  const code = input.replace(/\D/g, '');
  if (code.length !== AUTH_CODE_LENGTH) {
    throw new AuthValidationError(
      `Digite o código de ${AUTH_CODE_LENGTH} dígitos que enviamos para você.`,
      'invalid_code_format',
    );
  }
  return code;
}

export function sanitizeAuthCodeInput(input: string): string {
  return input.replace(/\D/g, '').slice(0, AUTH_CODE_LENGTH);
}

export function validateDisplayName(input: string): string {
  const name = input.trim().replace(/\s+/g, ' ');
  if (name.length < 2) {
    throw new AuthValidationError('Informe seu nome para criar a conta.', 'name_required');
  }
  if (name.length > 60) {
    throw new AuthValidationError('Use um nome com até 60 caracteres.', 'name_too_long');
  }
  return name;
}

export function validateAdultAge(input: string): number {
  const trimmed = input.trim();
  if (!/^\d{1,3}$/.test(trimmed)) {
    throw new AuthValidationError('Informe sua idade usando apenas números.', 'invalid_age');
  }
  const age = Number(trimmed);
  if (age < 18) {
    throw new AuthValidationError('O Vínculo é somente para pessoas com 18 anos ou mais.', 'underage');
  }
  if (age > 120) {
    throw new AuthValidationError('Confira a idade informada.', 'invalid_age');
  }
  return age;
}

export function resendCooldownRemaining(lastSentAtMs: number | null, nowMs: number): number {
  if (!lastSentAtMs) return 0;
  const elapsedSeconds = Math.floor((nowMs - lastSentAtMs) / 1000);
  return Math.max(0, AUTH_RESEND_COOLDOWN_SECONDS - elapsedSeconds);
}
