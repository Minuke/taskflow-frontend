import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  type ActivatedRouteSnapshot,
  Router,
  type RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { AuthStore } from '@core/services/auth-store';
import { authGuard } from './auth-guard';

describe('authGuard', () => {
  const isAuthenticated = signal(false);

  const executeGuard = () =>
    TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );

  beforeEach(() => {
    isAuthenticated.set(false);
    TestBed.configureTestingModule({
      providers: [{ provide: AuthStore, useValue: { isAuthenticated } }],
    });
  });

  it('permite el acceso si hay sesión iniciada', () => {
    isAuthenticated.set(true);

    expect(executeGuard()).toBe(true);
  });

  it('redirige a /login si no hay sesión', () => {
    const result = executeGuard();

    expect(result).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/login');
  });
});
