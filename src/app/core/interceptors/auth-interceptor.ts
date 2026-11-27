import type { HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthStore } from '@core/services/auth-store';
import { NotificationsStore } from '@core/services/notifications-store';
import {
  hasHttpStatus,
  SESSION_EXPIRED_MESSAGE,
  SessionExpiredError,
} from '@core/utils/http-error.util';
import { environment } from '@env/environment';
import { catchError, from, switchMap, throwError } from 'rxjs';

// Un 401 en estos endpoints NO debe provocar un refresh: credenciales incorrectas
// (login/registro) o sesión ya caducada (refresh/logout). Evita bucles infinitos.
const ENDPOINTS_WITHOUT_REFRESH = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
].map((path) => `${environment.apiUrl}${path}`);

function skipsRefresh(url: string): boolean {
  return ENDPOINTS_WITHOUT_REFRESH.some((endpoint) => url.startsWith(endpoint));
}

function withApiOptions(req: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> {
  if (token === null) {
    return req.clone({ withCredentials: true });
  }
  return req.clone({ withCredentials: true, setHeaders: { Authorization: `Bearer ${token}` } });
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }

  const authStore = inject(AuthStore);
  const router = inject(Router);
  const notifications = inject(NotificationsStore);
  const sentToken = authStore.accessToken();

  return next(withApiOptions(req, sentToken)).pipe(
    catchError((error: unknown) => {
      if (!hasHttpStatus(error, 401) || skipsRefresh(req.url)) {
        return throwError(() => error);
      }

      return from(authStore.refreshSession(sentToken)).pipe(
        switchMap((newToken) => {
          if (newToken === null) {
            if (sentToken !== null) {
              notifications.error(SESSION_EXPIRED_MESSAGE);
            }
            router.navigate(['/login']);
            return throwError(() => new SessionExpiredError());
          }
          // Un único reintento: si vuelve a fallar con 401, el error llega tal cual al llamador.
          return next(withApiOptions(req, newToken));
        }),
      );
    }),
  );
};
