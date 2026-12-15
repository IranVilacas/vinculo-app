export class ServiceError extends Error {
  readonly code: string;

  constructor(message: string, code = 'service_error') {
    super(message);
    this.name = 'ServiceError';
    this.code = code;
  }
}

export function toServiceError(error: unknown, fallbackMessage: string): ServiceError {
  if (error instanceof ServiceError) return error;

  if (error && typeof error === 'object') {
    const candidate = error as { message?: unknown; code?: unknown };
    const message = typeof candidate.message === 'string' ? candidate.message : fallbackMessage;
    const code = typeof candidate.code === 'string' ? candidate.code : 'service_error';
    return new ServiceError(message, code);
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
