import { httpResource } from '@angular/common/http';
import { computed, inject, Service, signal } from '@angular/core';
import type { RegisterPayload } from '@core/models/register-payload.model';
import type { User } from '@core/models/user.model';
import { AuthApi } from '@core/services/auth-api';
import { hasHttpStatus } from '@core/utils/http-error.util';
import { environment } from '@env/environment';

@Service()
export class AuthStore {
  private readonly authApi = inject(AuthApi);

  private readonly token = signal<string | null>(null);

  // Coordina renovaciones simultáneas: no es estado de UI, solo evita refrescos en paralelo.
  private refreshInFlight: Promise<string | null> | null = null;

  // Lectura reactiva: sin token (undefined) el resource queda inactivo y no hay petición.
  private readonly userResource = httpResource<User>(() =>
    this.token() === null ? undefined : `${environment.apiUrl}/auth/me`,
  );

  readonly accessToken = this.token.asReadonly();
  readonly isAuthenticated = computed(() => this.token() !== null);
  readonly user = computed(() => (this.userResource.hasValue() ? this.userResource.value() : null));

  async register(payload: RegisterPayload): Promise<void> {
    const response = await this.authApi.register(payload);
    this.token.set(response.access_token);
  }

  async login(email: string, password: string): Promise<void> {
    const response = await this.authApi.login(email, password);
    this.token.set(response.access_token);
  }

  // Si el servidor falla, la sesión se mantiene: la cookie de refresh seguiría vigente y
  // restauraría la sesión al recargar. El llamador debe avisar al usuario.
  async logout(): Promise<void> {
    await this.authApi.logout();
    this.token.set(null);
  }

  // Se ejecuta una vez al arrancar la app: si hay cookie de refresh válida, recupera la sesión.
  async restoreSession(): Promise<void> {
    try {
      await this.refreshSession();
    } catch {
      // Sin conexión o error inesperado: la app arranca sin sesión.
    }
  }

  // Devuelve el token vigente tras renovar, o null si la sesión ya no es válida (401 del refresh).
  // Cualquier otro error (red, 5xx) se propaga sin cerrar la sesión.
  refreshSession(staleToken: string | null = null): Promise<string | null> {
    const currentToken = this.token();
    if (currentToken !== null && currentToken !== staleToken) {
      // Otra petición ya renovó el token mientras esta esperaba: se reutiliza.
      return Promise.resolve(currentToken);
    }

    if (this.refreshInFlight === null) {
      this.refreshInFlight = this.requestNewToken().finally(() => {
        this.refreshInFlight = null;
      });
    }
    return this.refreshInFlight;
  }

  private async requestNewToken(): Promise<string | null> {
    try {
      const response = await this.authApi.refresh();
      this.token.set(response.access_token);
      return response.access_token;
    } catch (error) {
      if (hasHttpStatus(error, 401)) {
        this.token.set(null);
        return null;
      }
      throw error;
    }
  }
}
