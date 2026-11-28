import { HttpErrorResponse } from '@angular/common/http';
import {
  describeHttpError,
  getApiError,
  getApiFieldErrors,
  hasHttpStatus,
  SESSION_EXPIRED_MESSAGE,
  SessionExpiredError,
} from '@core/utils/http-error.util';

function httpError(status: number, body: unknown = null): HttpErrorResponse {
  return new HttpErrorResponse({ status, error: body });
}

describe('SessionExpiredError', () => {
  it('usa el mensaje de sesión caducada', () => {
    const error = new SessionExpiredError();

    expect(error.message).toBe(SESSION_EXPIRED_MESSAGE);
    expect(error.name).toBe('SessionExpiredError');
    expect(error).toBeInstanceOf(Error);
  });
});

describe('hasHttpStatus', () => {
  it('detecta el estado de un HttpErrorResponse', () => {
    expect(hasHttpStatus(httpError(409), 409)).toBe(true);
    expect(hasHttpStatus(httpError(409), 422)).toBe(false);
  });

  it('lee el estado cuando el error llega envuelto en un Error con "cause"', () => {
    const wrapped = new Error('resource', { cause: httpError(401) });

    expect(hasHttpStatus(wrapped, 401)).toBe(true);
  });

  it('devuelve false si no es un error HTTP', () => {
    expect(hasHttpStatus(new Error('otro'), 500)).toBe(false);
    expect(hasHttpStatus('texto', 500)).toBe(false);
    expect(hasHttpStatus(null, 500)).toBe(false);
  });
});

describe('getApiError', () => {
  it('devuelve el cuerpo si tiene un "detail" de texto', () => {
    const body = { detail: 'No encontrado.' };

    expect(getApiError(httpError(404, body))).toEqual(body);
  });

  it.each([
    ['sin cuerpo', null],
    ['cuerpo de texto', 'error'],
    ['sin detail', { message: 'x' }],
    ['detail que no es texto', { detail: 123 }],
  ])('devuelve null con %s', (_caso, body) => {
    expect(getApiError(httpError(400, body))).toBeNull();
  });

  it('devuelve null si no es un error HTTP', () => {
    expect(getApiError(new Error('otro'))).toBeNull();
  });
});

describe('getApiFieldErrors', () => {
  it('devuelve los errores por campo', () => {
    const errors = [{ field: 'email', message: 'Introduce un email válido.' }];

    expect(getApiFieldErrors(httpError(422, { detail: 'Datos no válidos', errors }))).toEqual(
      errors,
    );
  });

  it('devuelve una lista vacía si no hay errores por campo', () => {
    expect(getApiFieldErrors(httpError(422, { detail: 'Datos no válidos' }))).toEqual([]);
    expect(getApiFieldErrors(httpError(422, { detail: 'x', errors: null }))).toEqual([]);
    expect(getApiFieldErrors(new Error('otro'))).toEqual([]);
  });
});

describe('describeHttpError', () => {
  const fallback = 'Mensaje por defecto.';

  it('devuelve el mensaje de sesión caducada', () => {
    expect(describeHttpError(new SessionExpiredError(), fallback)).toBe(SESSION_EXPIRED_MESSAGE);
  });

  it('devuelve el texto por defecto si no es un error HTTP', () => {
    expect(describeHttpError(new Error('otro'), fallback)).toBe(fallback);
  });

  it('avisa de que no hay conexión cuando el estado es 0', () => {
    expect(describeHttpError(httpError(0), fallback)).toContain('No se ha podido conectar');
  });

  it.each([500, 502, 503])('avisa de un problema del servidor con el estado %i', (status) => {
    expect(describeHttpError(httpError(status, { detail: 'interno' }), fallback)).toContain(
      'El servidor ha tenido un problema',
    );
  });

  it('usa el "detail" del backend en los errores 4xx', () => {
    const error = httpError(409, { detail: 'Ese email ya está registrado.' });

    expect(describeHttpError(error, fallback)).toBe('Ese email ya está registrado.');
  });

  it('usa el texto por defecto si un 4xx no trae "detail"', () => {
    expect(describeHttpError(httpError(400), fallback)).toBe(fallback);
  });

  it('entiende un error envuelto en "cause"', () => {
    const wrapped = new Error('resource', { cause: httpError(404, { detail: 'No existe.' }) });

    expect(describeHttpError(wrapped, fallback)).toBe('No existe.');
  });
});
