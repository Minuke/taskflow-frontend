import { HttpErrorResponse } from '@angular/common/http';
import { HttpTestingController } from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { RegisterPayload } from '@core/models/register-payload.model';
import { environment } from '@env/environment';
import { buildUser } from '../../../testing/factories';
import { AuthApi } from './auth-api';
import { AuthStore } from './auth-store';

function tokenResponse(accessToken: string) {
  return { access_token: accessToken, token_type: 'bearer' };
}

function httpError(status: number): HttpErrorResponse {
  return new HttpErrorResponse({ status });
}

describe('AuthStore', () => {
  const authApi = {
    register: vi.fn<AuthApi['register']>(),
    login: vi.fn<AuthApi['login']>(),
    refresh: vi.fn<AuthApi['refresh']>(),
    logout: vi.fn<AuthApi['logout']>(),
  };

  let store: AuthStore;

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({ providers: [{ provide: AuthApi, useValue: authApi }] });
    store = TestBed.inject(AuthStore);
  });

  describe('estado inicial', () => {
    it('no hay sesión, ni token, ni usuario', () => {
      expect(store.isAuthenticated()).toBe(false);
      expect(store.accessToken()).toBeNull();
      expect(store.user()).toBeNull();
    });
  });

  describe('login', () => {
    it('guarda el token y marca la sesión como iniciada', async () => {
      authApi.login.mockResolvedValue(tokenResponse('token-1'));

      await store.login('ana@example.com', 'Abcdefg1!');

      expect(authApi.login).toHaveBeenCalledWith('ana@example.com', 'Abcdefg1!');
      expect(store.accessToken()).toBe('token-1');
      expect(store.isAuthenticated()).toBe(true);
    });

    it('si falla, propaga el error y no inicia sesión', async () => {
      const error = httpError(401);
      authApi.login.mockRejectedValue(error);

      await expect(store.login('ana@example.com', 'mala')).rejects.toBe(error);

      expect(store.isAuthenticated()).toBe(false);
    });
  });

  describe('register', () => {
    const payload: RegisterPayload = {
      name: 'Ana',
      email: 'ana@example.com',
      password: 'Abcdefg1!',
      confirmPassword: 'Abcdefg1!',
    };

    it('guarda el token y marca la sesión como iniciada', async () => {
      authApi.register.mockResolvedValue(tokenResponse('token-2'));

      await store.register(payload);

      expect(authApi.register).toHaveBeenCalledWith(payload);
      expect(store.accessToken()).toBe('token-2');
      expect(store.isAuthenticated()).toBe(true);
    });

    it('si falla, propaga el error y no inicia sesión', async () => {
      authApi.register.mockRejectedValue(httpError(409));

      await expect(store.register(payload)).rejects.toBeInstanceOf(HttpErrorResponse);

      expect(store.isAuthenticated()).toBe(false);
    });
  });

  describe('usuario actual', () => {
    it('se carga desde /auth/me cuando hay token', async () => {
      const httpMock = TestBed.inject(HttpTestingController);
      authApi.login.mockResolvedValue(tokenResponse('token-1'));
      const user = buildUser({ id: 4, name: 'Luis' });

      await store.login('luis@example.com', 'Abcdefg1!');
      TestBed.tick();
      httpMock.expectOne(`${environment.apiUrl}/auth/me`).flush(user);
      await TestBed.inject(ApplicationRef).whenStable();

      expect(store.user()).toEqual(user);
    });

    it('no se pide nada al servidor mientras no hay sesión', () => {
      const httpMock = TestBed.inject(HttpTestingController);

      TestBed.tick();

      httpMock.expectNone(`${environment.apiUrl}/auth/me`);
    });
  });

  describe('logout', () => {
    it('cierra la sesión local tras avisar al servidor', async () => {
      authApi.login.mockResolvedValue(tokenResponse('token-1'));
      authApi.logout.mockResolvedValue();
      await store.login('ana@example.com', 'Abcdefg1!');

      await store.logout();

      expect(authApi.logout).toHaveBeenCalledOnce();
      expect(store.isAuthenticated()).toBe(false);
      expect(store.accessToken()).toBeNull();
    });

    it('si el servidor falla, mantiene la sesión y propaga el error', async () => {
      authApi.login.mockResolvedValue(tokenResponse('token-1'));
      authApi.logout.mockRejectedValue(httpError(500));
      await store.login('ana@example.com', 'Abcdefg1!');

      await expect(store.logout()).rejects.toBeInstanceOf(HttpErrorResponse);

      expect(store.isAuthenticated()).toBe(true);
    });
  });

  describe('restoreSession', () => {
    it('recupera la sesión si la cookie de refresh es válida', async () => {
      authApi.refresh.mockResolvedValue(tokenResponse('token-restaurado'));

      await store.restoreSession();

      expect(store.accessToken()).toBe('token-restaurado');
      expect(store.isAuthenticated()).toBe(true);
    });

    it('arranca sin sesión si el refresh devuelve 401', async () => {
      authApi.refresh.mockRejectedValue(httpError(401));

      await store.restoreSession();

      expect(store.isAuthenticated()).toBe(false);
    });

    it('no lanza error aunque el servidor no responda', async () => {
      authApi.refresh.mockRejectedValue(httpError(0));

      await expect(store.restoreSession()).resolves.toBeUndefined();

      expect(store.isAuthenticated()).toBe(false);
    });
  });

  describe('refreshSession', () => {
    async function loginWith(token: string): Promise<void> {
      authApi.login.mockResolvedValue(tokenResponse(token));
      await store.login('ana@example.com', 'Abcdefg1!');
    }

    it('renueva el token y lo devuelve', async () => {
      authApi.refresh.mockResolvedValue(tokenResponse('nuevo'));

      await expect(store.refreshSession()).resolves.toBe('nuevo');

      expect(store.accessToken()).toBe('nuevo');
    });

    it('reutiliza el token actual si otra petición ya lo renovó', async () => {
      await loginWith('renovado');

      await expect(store.refreshSession('caducado')).resolves.toBe('renovado');

      expect(authApi.refresh).not.toHaveBeenCalled();
    });

    it('renueva si el token actual es el mismo que falló', async () => {
      await loginWith('caducado');
      authApi.refresh.mockResolvedValue(tokenResponse('nuevo'));

      await expect(store.refreshSession('caducado')).resolves.toBe('nuevo');

      expect(authApi.refresh).toHaveBeenCalledOnce();
    });

    it('varias renovaciones simultáneas hacen una sola petición', async () => {
      let resolveRefresh: (value: ReturnType<typeof tokenResponse>) => void = () => undefined;
      authApi.refresh.mockReturnValue(
        new Promise((resolve) => {
          resolveRefresh = resolve;
        }),
      );

      const first = store.refreshSession();
      const second = store.refreshSession();
      resolveRefresh(tokenResponse('unico'));

      await expect(Promise.all([first, second])).resolves.toEqual(['unico', 'unico']);
      expect(authApi.refresh).toHaveBeenCalledOnce();
    });

    it('permite una nueva renovación cuando la anterior terminó', async () => {
      authApi.refresh.mockResolvedValueOnce(tokenResponse('primero'));
      await store.refreshSession();

      authApi.refresh.mockResolvedValueOnce(tokenResponse('segundo'));
      await store.refreshSession('primero');

      expect(authApi.refresh).toHaveBeenCalledTimes(2);
      expect(store.accessToken()).toBe('segundo');
    });

    it('devuelve null y cierra la sesión si el refresh responde 401', async () => {
      await loginWith('caducado');
      authApi.refresh.mockRejectedValue(httpError(401));

      await expect(store.refreshSession('caducado')).resolves.toBeNull();

      expect(store.isAuthenticated()).toBe(false);
    });

    it('propaga otros errores sin cerrar la sesión', async () => {
      await loginWith('caducado');
      const error = httpError(503);
      authApi.refresh.mockRejectedValue(error);

      await expect(store.refreshSession('caducado')).rejects.toBe(error);

      expect(store.accessToken()).toBe('caducado');
    });
  });
});
