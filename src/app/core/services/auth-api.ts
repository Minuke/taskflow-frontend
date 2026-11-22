import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import type { RegisterPayload } from '@core/models/register-payload.model';
import type { TokenResponse } from '@core/models/token-response.model';
import { environment } from '@env/environment';
import { firstValueFrom } from 'rxjs';

@Service()
export class AuthApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/auth`;

  register(payload: RegisterPayload): Promise<TokenResponse> {
    const request$ = this.http.post<TokenResponse>(`${this.baseUrl}/register`, payload);
    return firstValueFrom(request$);
  }

  login(email: string, password: string): Promise<TokenResponse> {
    // El backend espera un formulario (estándar OAuth2) donde "username" lleva el email.
    // URLSearchParams codifica bien cualquier carácter (HttpParams deja el "+" sin codificar).
    const body = new URLSearchParams({ username: email, password }).toString();
    const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
    const request$ = this.http.post<TokenResponse>(`${this.baseUrl}/login`, body, { headers });
    return firstValueFrom(request$);
  }

  refresh(): Promise<TokenResponse> {
    // Sin cuerpo: el refresh token viaja en la cookie httpOnly.
    return firstValueFrom(this.http.post<TokenResponse>(`${this.baseUrl}/refresh`, null));
  }

  logout(): Promise<void> {
    return firstValueFrom(this.http.post<void>(`${this.baseUrl}/logout`, null));
  }
}
