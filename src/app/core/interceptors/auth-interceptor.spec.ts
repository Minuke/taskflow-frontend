import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthStore } from '@core/services/auth-store';
import { NotificationsStore } from '@core/services/notifications-store';
import {
  hasHttpStatus,
  SESSION_EXPIRED_MESSAGE,
  SessionExpiredError,
} from '@core/utils/http-error.util';
import { environment } from '@env/environment';
import { firstValueFrom } from 'rxjs';
import { authInterceptor } from './auth-interceptor';

interface Outcome {
  value?: unknown;
  error?: unknown;
}

const UNAUTHORIZED = { status: 401, statusText: 'Unauthorized' };

// Deja que se resuelvan las promesas pendientes (el interceptor espera a refreshSession).
const flushPromises = () => new Promise<void>((resolve) => setTimeout(resolve));

describe('authInterceptor', () => {
  const apiUrl = environment.apiUrl;
  const tasksUrl = `${apiUrl}/tasks`;

  const authStore = {
    accessToken: vi.fn<() => string | null>(),
    refreshSession: vi.fn<AuthStore['refreshSession']>(),
  };
  const router = { navigate: vi.fn<Router['navigate']>() };

  let http: HttpClient;
  let httpMock: HttpTestingController;
  let notifications: NotificationsStore;

  // Lanza una petición GET y devuelve su resultado (valor o error) sin dejar rechazos sin atender.
  function send(url: string): Promise<Outcome> {
    return firstValueFrom(http.get(url)).then(
      (value) => ({ value }),
      (error: unknown) => ({ error }),
    );
  }

  beforeEach(() => {
    vi.resetAllMocks();
    authStore.accessToken.mockReturnValue(null);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthStore, useValue: authStore },
        { provide: Router, useValue: router },
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    notifications = TestBed.inject(NotificationsStore);
  });

  afterEach(() => {
    httpMock.verify();
  });

  describe('peticiones fuera de la API', () => {
    it('pasan sin cambios: ni cookies ni token', async () => {
      authStore.accessToken.mockReturnValue('token-1');

      const outcome = send('https://otra-web.com/datos');
      const req = httpMock.expectOne('https://otra-web.com/datos');
      req.flush({ ok: true });

      expect(req.request.withCredentials).toBe(false);
      expect(req.request.headers.has('Authorization')).toBe(false);
      expect(authStore.accessToken).not.toHaveBeenCalled();
      expect(await outcome).toEqual({ value: { ok: true } });
    });
  });

  describe('peticiones a la API', () => {
    it('con sesión añaden el token y envían las cookies', async () => {
      authStore.accessToken.mockReturnValue('token-1');

      const outcome = send(tasksUrl);
      const req = httpMock.expectOne(tasksUrl);
      req.flush([]);

      expect(req.request.headers.get('Authorization')).toBe('Bearer token-1');
      expect(req.request.withCredentials).toBe(true);
      expect(await outcome).toEqual({ value: [] });
    });

    it('sin sesión no añaden token, pero sí envían las cookies', async () => {
      const outcome = send(`${apiUrl}/auth/refresh`);
      const req = httpMock.expectOne(`${apiUrl}/auth/refresh`);
      req.flush({});

      expect(req.request.headers.has('Authorization')).toBe(false);
      expect(req.request.withCredentials).toBe(true);
      await outcome;
    });
  });

  describe('errores que no son 401', () => {
    it.each([400, 403, 404, 422, 500])(
      'el %i llega tal cual, sin intentar renovar',
      async (status) => {
        authStore.accessToken.mockReturnValue('token-1');

        const outcome = send(tasksUrl);
        httpMock.expectOne(tasksUrl).flush({ detail: 'x' }, { status, statusText: 'Error' });

        expect(hasHttpStatus((await outcome).error, status)).toBe(true);
        expect(authStore.refreshSession).not.toHaveBeenCalled();
        expect(router.navigate).not.toHaveBeenCalled();
      },
    );
  });

  describe('401 en endpoints que no se renuevan', () => {
    it.each(['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'])(
      '%s devuelve el 401 sin intentar renovar',
      async (path) => {
        authStore.accessToken.mockReturnValue('token-1');

        const outcome = send(`${apiUrl}${path}`);
        httpMock.expectOne(`${apiUrl}${path}`).flush({ detail: 'x' }, UNAUTHORIZED);

        expect(hasHttpStatus((await outcome).error, 401)).toBe(true);
        expect(authStore.refreshSession).not.toHaveBeenCalled();
        expect(router.navigate).not.toHaveBeenCalled();
        expect(notifications.toasts()).toEqual([]);
      },
    );
  });

  describe('401 en un endpoint protegido', () => {
    beforeEach(() => {
      authStore.accessToken.mockReturnValue('viejo');
    });

    it('renueva la sesión y repite la petición con el token nuevo', async () => {
      authStore.refreshSession.mockResolvedValue('nuevo');

      const outcome = send(tasksUrl);
      httpMock.expectOne(tasksUrl).flush({ detail: 'Caducado' }, UNAUTHORIZED);
      await flushPromises();
      const retry = httpMock.expectOne(tasksUrl);
      retry.flush([{ id: 1 }]);

      expect(authStore.refreshSession).toHaveBeenCalledWith('viejo');
      expect(retry.request.headers.get('Authorization')).toBe('Bearer nuevo');
      expect(retry.request.withCredentials).toBe(true);
      expect(await outcome).toEqual({ value: [{ id: 1 }] });
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('solo reintenta una vez: si vuelve a dar 401, el error llega al llamador', async () => {
      authStore.refreshSession.mockResolvedValue('nuevo');

      const outcome = send(tasksUrl);
      httpMock.expectOne(tasksUrl).flush({ detail: 'x' }, UNAUTHORIZED);
      await flushPromises();
      httpMock.expectOne(tasksUrl).flush({ detail: 'x' }, UNAUTHORIZED);

      expect(hasHttpStatus((await outcome).error, 401)).toBe(true);
      expect(authStore.refreshSession).toHaveBeenCalledOnce();
      httpMock.expectNone(tasksUrl);
    });

    it('si el reintento falla por otro motivo, ese error llega al llamador', async () => {
      authStore.refreshSession.mockResolvedValue('nuevo');

      const outcome = send(tasksUrl);
      httpMock.expectOne(tasksUrl).flush({ detail: 'x' }, UNAUTHORIZED);
      await flushPromises();
      httpMock.expectOne(tasksUrl).flush({ detail: 'x' }, { status: 500, statusText: 'Error' });

      expect(hasHttpStatus((await outcome).error, 500)).toBe(true);
    });

    it('varias peticiones con 401 a la vez se repiten todas con el token nuevo', async () => {
      authStore.refreshSession.mockResolvedValue('nuevo');
      const categoriesUrl = `${apiUrl}/categories`;

      const first = send(tasksUrl);
      const second = send(categoriesUrl);
      httpMock.expectOne(tasksUrl).flush({ detail: 'x' }, UNAUTHORIZED);
      httpMock.expectOne(categoriesUrl).flush({ detail: 'x' }, UNAUTHORIZED);
      await flushPromises();
      const retryFirst = httpMock.expectOne(tasksUrl);
      const retrySecond = httpMock.expectOne(categoriesUrl);
      retryFirst.flush(['tareas']);
      retrySecond.flush(['categorías']);

      expect(retryFirst.request.headers.get('Authorization')).toBe('Bearer nuevo');
      expect(retrySecond.request.headers.get('Authorization')).toBe('Bearer nuevo');
      expect(authStore.refreshSession).toHaveBeenCalledTimes(2);
      expect(authStore.refreshSession).toHaveBeenNthCalledWith(1, 'viejo');
      expect(authStore.refreshSession).toHaveBeenNthCalledWith(2, 'viejo');
      expect(await first).toEqual({ value: ['tareas'] });
      expect(await second).toEqual({ value: ['categorías'] });
    });

    it('si la sesión no se puede renovar, avisa, redirige a /login y devuelve SessionExpiredError', async () => {
      authStore.refreshSession.mockResolvedValue(null);

      const outcome = send(tasksUrl);
      httpMock.expectOne(tasksUrl).flush({ detail: 'x' }, UNAUTHORIZED);

      expect((await outcome).error).toBeInstanceOf(SessionExpiredError);
      expect(router.navigate).toHaveBeenCalledWith(['/login']);
      expect(notifications.toasts().map((toast) => [toast.type, toast.message])).toEqual([
        ['error', SESSION_EXPIRED_MESSAGE],
      ]);
      httpMock.expectNone(tasksUrl);
    });

    it('si falla la renovación por un error de red, lo propaga sin cerrar la sesión', async () => {
      const networkError = new HttpErrorResponse({ status: 0 });
      authStore.refreshSession.mockRejectedValue(networkError);

      const outcome = send(tasksUrl);
      httpMock.expectOne(tasksUrl).flush({ detail: 'x' }, UNAUTHORIZED);

      expect((await outcome).error).toBe(networkError);
      expect(router.navigate).not.toHaveBeenCalled();
      expect(notifications.toasts()).toEqual([]);
    });
  });

  describe('401 sin haber tenido sesión', () => {
    it('redirige a /login sin mostrar el aviso de sesión caducada', async () => {
      authStore.accessToken.mockReturnValue(null);
      authStore.refreshSession.mockResolvedValue(null);

      const outcome = send(tasksUrl);
      httpMock.expectOne(tasksUrl).flush({ detail: 'x' }, UNAUTHORIZED);

      expect((await outcome).error).toBeInstanceOf(SessionExpiredError);
      expect(authStore.refreshSession).toHaveBeenCalledWith(null);
      expect(router.navigate).toHaveBeenCalledWith(['/login']);
      expect(notifications.toasts()).toEqual([]);
    });
  });
});
