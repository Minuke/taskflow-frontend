import { httpResource } from '@angular/common/http';
import { computed, inject, Service, signal } from '@angular/core';
import type { RegisterPayload } from '@core/models/register-payload.model';
import type { User } from '@core/models/user.model';
import { AuthApi } from '@core/services/auth-api';
import { environment } from '@env/environment';

@Service()
export class AuthStore {
  private readonly authApi = inject(AuthApi);

  private readonly token = signal<string | null>(null);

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

  async logout(): Promise<void> {
    try {
      await this.authApi.logout();
    } catch {
      // Cierre "best effort": si el servidor no responde, la sesión local se cierra igualmente.
    } finally {
      this.token.set(null);
    }
  }
}
