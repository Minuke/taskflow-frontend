import { HttpErrorResponse } from '@angular/common/http';
import type { ApiError, ApiFieldError } from '@core/models/api-error.model';

const NETWORK_ERROR_MESSAGE =
  'No se ha podido conectar con el servidor. Comprueba tu conexión e inténtalo de nuevo.';
const SERVER_ERROR_MESSAGE = 'El servidor ha tenido un problema. Inténtalo de nuevo más tarde.';

export const SESSION_EXPIRED_MESSAGE = 'Tu sesión ha caducado. Inicia sesión de nuevo.';

// Error que recibe quien hizo una petición cuando la sesión ya no se pudo renovar.
export class SessionExpiredError extends Error {
  constructor() {
    super(SESSION_EXPIRED_MESSAGE);
    this.name = 'SessionExpiredError';
  }
}

function toHttpError(error: unknown): HttpErrorResponse | null {
  // Un resource puede entregar el error envuelto en un Error cuya "cause" es el HttpErrorResponse.
  const source = error instanceof Error && error.cause !== undefined ? error.cause : error;
  return source instanceof HttpErrorResponse ? source : null;
}

function isApiError(body: unknown): body is ApiError {
  return (
    typeof body === 'object' && body !== null && 'detail' in body && typeof body.detail === 'string'
  );
}

export function hasHttpStatus(error: unknown, status: number): boolean {
  return toHttpError(error)?.status === status;
}

export function getApiError(error: unknown): ApiError | null {
  const body: unknown = toHttpError(error)?.error;
  return isApiError(body) ? body : null;
}

export function getApiFieldErrors(error: unknown): ApiFieldError[] {
  return getApiError(error)?.errors ?? [];
}

// Mensaje claro para el usuario: sin conexión, fallo del servidor, o el "detail" seguro del backend.
export function describeHttpError(error: unknown, fallback: string): string {
  if (error instanceof SessionExpiredError) {
    return SESSION_EXPIRED_MESSAGE;
  }

  const httpError = toHttpError(error);
  if (httpError === null) {
    return fallback;
  }
  if (httpError.status === 0) {
    return NETWORK_ERROR_MESSAGE;
  }
  if (httpError.status >= 500) {
    return SERVER_ERROR_MESSAGE;
  }
  return getApiError(error)?.detail ?? fallback;
}
