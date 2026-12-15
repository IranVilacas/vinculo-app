import {
  formatPhoneInput,
  maskEmail,
  maskPhone,
  normalizeAuthCode,
  normalizeEmail,
  normalizePhone,
  parseAuthIdentifier,
  resendCooldownRemaining,
  sanitizeAuthCodeInput,
  validateAdultAge,
  validateDisplayName,
} from '../src/domain/auth';
import { translateServiceErrorMessage } from '../src/services/errors';
import {
  getMockAccount,
  requestMockAuthCode,
  resetMockAuth,
  restoreMockAccount,
  verifyMockAuthCode,
} from '../src/services/mockAuth';

describe('validação de e-mail', () => {
  it('normaliza espaços e maiúsculas', () => {
    expect(normalizeEmail('  Pessoa@Exemplo.COM ')).toBe('pessoa@exemplo.com');
    expect(parseAuthIdentifier('email', 'Pessoa@Exemplo.com').masked).toBe('pe••••@exemplo.com');
    expect(maskEmail('a@exemplo.com')).toBe('a••@exemplo.com');
  });

  it('recusa e-mails inválidos com mensagem em português', () => {
    for (const invalid of ['', 'sem-arroba', 'a@b', 'a..b@exemplo.com', '.a@exemplo.com', 'a b@exemplo.com']) {
      expect(() => normalizeEmail(invalid)).toThrow(/e-mail/i);
    }
  });
});

describe('validação de telefone BR e internacional', () => {
  it('normaliza celular brasileiro para E.164', () => {
    expect(normalizePhone('(22) 99999-0000')).toBe('+5522999990000');
    expect(normalizePhone('22 99999 0000')).toBe('+5522999990000');
    expect(normalizePhone('+55 (22) 99999-0000')).toBe('+5522999990000');
    expect(normalizePhone('55 22 99999-0000')).toBe('+5522999990000');
    expect(normalizePhone('022 99999-0000')).toBe('+5522999990000');
    expect(maskPhone('+5522999990000')).toContain('-0000');
  });

  it('aceita internacional com código do país', () => {
    expect(normalizePhone('+351 912 345 678')).toBe('+351912345678');
    expect(normalizePhone('+1 (415) 555-0132')).toBe('+14155550132');
    expect(normalizePhone('00351 912 345 678')).toBe('+351912345678');
  });

  it('recusa fixo, DDD inválido, curto e letras', () => {
    for (const invalid of ['(22) 3333-0000', '(20) 99999-0000', '99999-0000', 'telefone', '+0123']) {
      expect(() => normalizePhone(invalid)).toThrow(/telefone|celular|DDD|código do país/i);
    }
  });

  it('formata enquanto digita', () => {
    expect(formatPhoneInput('22999990000')).toBe('(22) 99999-0000');
    expect(formatPhoneInput('+5522999990000')).toBe('+55 (22) 99999-0000');
    expect(formatPhoneInput('22')).toBe('(22');
  });
});

describe('código, perfil e cooldown', () => {
  it('sanitiza e valida código de 6 dígitos', () => {
    expect(sanitizeAuthCodeInput('12a34-5678')).toBe('123456');
    expect(normalizeAuthCode('123 456')).toBe('123456');
    expect(() => normalizeAuthCode('12345')).toThrow(/6 dígitos/);
  });

  it('valida nome e maioridade sem transformar inválido em 18', () => {
    expect(validateDisplayName('  Ana   Maria ')).toBe('Ana Maria');
    expect(validateAdultAge('18')).toBe(18);
    expect(() => validateAdultAge('17')).toThrow(/18 anos ou mais/);
    expect(() => validateAdultAge('abc')).toThrow(/apenas números/);
    expect(() => validateDisplayName('A')).toThrow(/nome/i);
  });

  it('calcula cooldown de reenvio', () => {
    const sentAt = 1_000_000;
    expect(resendCooldownRemaining(sentAt, sentAt)).toBe(60);
    expect(resendCooldownRemaining(sentAt, sentAt + 30_000)).toBe(30);
    expect(resendCooldownRemaining(sentAt, sentAt + 61_000)).toBe(0);
    expect(resendCooldownRemaining(null, sentAt)).toBe(0);
  });
});

describe('mock local sem duplicar conta', () => {
  beforeEach(() => resetMockAuth());

  it('cadastra por e-mail, confirma código e depois entra sem duplicar', () => {
    const identifier = parseAuthIdentifier('email', 'Pessoa@Exemplo.com');
    const requested = requestMockAuthCode(identifier, 'sign-up', { displayName: 'Pessoa', age: 30 }, 1000);
    expect(requested.demoCode).toMatch(/^\d{6}$/);

    const account = verifyMockAuthCode(identifier, requested.demoCode, 2000);
    expect(account.identifier).toBe('pessoa@exemplo.com');
    expect(getMockAccount(identifier)?.id).toBe(account.id);

    expect(() => requestMockAuthCode(identifier, 'sign-up', {}, 100_000)).toThrow(/Já existe uma conta/);

    const login = requestMockAuthCode(identifier, 'sign-in', {}, 100_000);
    const sameAccount = verifyMockAuthCode(identifier, login.demoCode, 101_000);
    expect(sameAccount.id).toBe(account.id);
  });

  it('cadastra por telefone e recusa login de conta inexistente', () => {
    const identifier = parseAuthIdentifier('phone', '(22) 99999-0000');
    expect(() => requestMockAuthCode(identifier, 'sign-in', {}, 1000)).toThrow(/Não encontramos uma conta/);

    const requested = requestMockAuthCode(identifier, 'sign-up', { displayName: 'Pessoa', age: 25 }, 1000);
    const account = verifyMockAuthCode(identifier, requested.demoCode, 2000);
    expect(account.identifier).toBe('+5522999990000');
    expect(() => requestMockAuthCode(identifier, 'sign-up', {}, 100_000)).toThrow(/Já existe uma conta/);
  });

  it('aplica cooldown, expiração e limite de tentativas', () => {
    const identifier = parseAuthIdentifier('email', 'a@exemplo.com');
    const requested = requestMockAuthCode(identifier, 'sign-up', {}, 0);
    expect(() => requestMockAuthCode(identifier, 'sign-up', {}, 30_000)).toThrow(/Aguarde 30 segundos/);
    expect(() => verifyMockAuthCode(identifier, '000000' === requested.demoCode ? '111111' : '000000', 1000)).toThrow(/Código incorreto/);
    expect(() => verifyMockAuthCode(identifier, requested.demoCode, 11 * 60 * 1000)).toThrow(/expirou/);
  });

  it('restaura conta demonstrativa sem criar duplicada', () => {
    const identifier = parseAuthIdentifier('phone', '+55 22 99999-0000');
    const first = restoreMockAccount(identifier, { displayName: 'Pessoa', age: 30 }, 1000);
    const second = restoreMockAccount(identifier, {}, 2000);
    expect(second.id).toBe(first.id);
  });
});

describe('erros do provedor em português', () => {
  it('traduz erros conhecidos e não vaza inglês cru', () => {
    expect(translateServiceErrorMessage('Invalid login credentials', 'fallback')).toMatch(/incorretos/);
    expect(translateServiceErrorMessage('Token has expired or is invalid', 'fallback')).toMatch(/expirado/);
    expect(translateServiceErrorMessage('Email rate limit exceeded', 'fallback')).toMatch(/Muitas tentativas/);
    expect(translateServiceErrorMessage('Unexpected provider failure', 'Tente novamente.')).toBe('Tente novamente.');
  });
});
