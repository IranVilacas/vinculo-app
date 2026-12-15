export class ServiceError extends Error {
  readonly code: string;

  constructor(message: string, code = 'service_error') {
    super(message);
    this.name = 'ServiceError';
    this.code = code;
  }
}

const PORTUGUESE_ERROR_MESSAGES: Array<{ pattern: RegExp; message: string; code: string }> = [
  {
    pattern: /profile_not_ready/i,
    message:
      'Seu perfil ainda precisa ser concluído e passar pela verificação adulta antes da descoberta.',
    code: 'profile_not_ready',
  },
  {
    pattern: /profile_not_available/i,
    message: 'Este perfil não está disponível no momento.',
    code: 'profile_not_available',
  },
  {
    pattern: /profile_blocked/i,
    message: 'Este perfil está bloqueado.',
    code: 'profile_blocked',
  },
  {
    pattern: /premium_required/i,
    message: 'A busca em outra cidade, estado ou país é um recurso Premium.',
    code: 'premium_required',
  },
  {
    pattern: /daily_like_limit/i,
    message: 'Você atingiu o limite gratuito de 30 curtidas hoje.',
    code: 'daily_like_limit',
  },
  {
    pattern: /auth_required/i,
    message: 'Sua sessão expirou. Entre novamente para continuar.',
    code: 'auth_required',
  },
  {
    pattern: /could not find the function|pgrst202/i,
    message:
      'O banco ainda não tem todas as funções do Vínculo. Execute o schema.sql atualizado no SQL Editor do Supabase.',
    code: 'schema_outdated',
  },
  {
    pattern: /invalid login credentials|invalid credentials/i,
    message: 'E-mail/telefone ou senha incorretos. Confira os dados e tente novamente.',
    code: 'invalid_credentials',
  },
  {
    pattern: /email not confirmed|phone not confirmed|not confirmed/i,
    message: 'Confirme seu e-mail ou telefone com o código enviado antes de entrar.',
    code: 'confirmation_required',
  },
  {
    pattern: /user already registered|already registered|already exists|duplicate/i,
    message: 'Já existe uma conta com estes dados. Use “Entrar” para receber um novo código.',
    code: 'account_already_exists',
  },
  {
    pattern: /signups not allowed|signup.*disabled|user not found|no user/i,
    message: 'Não encontramos uma conta com estes dados. Confira ou crie uma conta.',
    code: 'account_not_found',
  },
  {
    pattern: /token.*expired|otp.*expired|expired.*token|invalid.*token|token.*invalid|invalid.*otp/i,
    message: 'Código incorreto ou expirado. Confira o código mais recente ou peça outro.',
    code: 'invalid_or_expired_code',
  },
  {
    pattern: /rate limit|too many requests|over_email_send_rate_limit|over_sms_send_rate_limit|security purposes.*seconds/i,
    message: 'Muitas tentativas em pouco tempo. Aguarde um pouco e tente novamente.',
    code: 'rate_limited',
  },
  {
    pattern: /invalid phone|phone.*invalid|sms.*not.*enabled|phone provider/i,
    message: 'Não foi possível enviar o SMS. Confira o número com código do país e tente novamente.',
    code: 'sms_unavailable',
  },
  {
    pattern: /invalid email|email.*invalid/i,
    message: 'Informe um e-mail válido, como nome@exemplo.com.',
    code: 'invalid_email',
  },
  {
    pattern: /password.*(short|weak|at least)/i,
    message: 'A senha deve ter pelo menos 8 caracteres.',
    code: 'weak_password',
  },
  {
    pattern: /network|fetch failed|failed to fetch|timeout/i,
    message: 'Sem conexão no momento. Verifique sua internet e tente novamente.',
    code: 'network_error',
  },
];

export function translateServiceErrorMessage(message: string, fallbackMessage: string): string {
  const match = PORTUGUESE_ERROR_MESSAGES.find(({ pattern }) => pattern.test(message));
  if (match) return match.message;
  // Mensagens já em português dos nossos serviços são preservadas; textos crus
  // do provedor em inglês não vazam para a interface.
  return /[ãõçáéíóúâêôà]/i.test(message) ? message : fallbackMessage;
}

export function toServiceError(error: unknown, fallbackMessage: string): ServiceError {
  if (error instanceof ServiceError) return error;

  if (error && typeof error === 'object') {
    const candidate = error as { message?: unknown; code?: unknown; name?: unknown };
    const rawMessage = typeof candidate.message === 'string' ? candidate.message : fallbackMessage;
    const known = PORTUGUESE_ERROR_MESSAGES.find(({ pattern }) => pattern.test(rawMessage));
    const code =
      typeof candidate.code === 'string' && candidate.code
        ? candidate.code
        : known?.code ?? 'service_error';
    return new ServiceError(translateServiceErrorMessage(rawMessage, fallbackMessage), code);
  }

  return new ServiceError(fallbackMessage);
}

export function assertNoError(error: unknown, fallbackMessage: string): void {
  if (error) throw toServiceError(error, fallbackMessage);
}

/** Como assertNoError, mas também garante que a consulta retornou dados. */
export function requireData<T>(data: T | null, error: unknown, fallbackMessage: string): T {
  assertNoError(error, fallbackMessage);
  if (data === null) throw new ServiceError(fallbackMessage, 'empty_result');
  return data;
}
