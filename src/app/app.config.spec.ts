import { formatDate } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthStore } from '@core/services/auth-store';
import { appConfig } from './app.config';
import { routes } from './app.routes';

describe('appConfig', () => {
  const authStore = { restoreSession: vi.fn<AuthStore['restoreSession']>() };

  beforeEach(() => {
    vi.resetAllMocks();
    authStore.restoreSession.mockResolvedValue();
    TestBed.configureTestingModule({
      providers: [...appConfig.providers, { provide: AuthStore, useValue: authStore }],
    });
  });

  it('restaura la sesión al arrancar la aplicación', async () => {
    await TestBed.inject(Router).navigateByUrl('/login');

    expect(authStore.restoreSession).toHaveBeenCalledOnce();
  });

  it('registra las rutas de la aplicación', () => {
    expect(TestBed.inject(Router).config.map((route) => route.path)).toEqual(
      routes.map((route) => route.path),
    );
  });

  it('tiene registrado el idioma español para fechas', () => {
    expect(formatDate('2026-03-15T12:00:00Z', 'MMMM', 'es')).toBe('marzo');
  });
});
