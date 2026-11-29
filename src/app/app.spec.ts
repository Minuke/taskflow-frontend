import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { AuthStore } from '@core/services/auth-store';
import { NotificationsStore } from '@core/services/notifications-store';
import { queryAll, queryOne, textOf } from '../testing/dom';
import { App } from './app';

describe('App', () => {
  const isAuthenticated = signal(false);

  let fixture: ComponentFixture<App>;
  let notifications: NotificationsStore;

  beforeEach(async () => {
    isAuthenticated.set(false);
    TestBed.configureTestingModule({
      providers: [{ provide: AuthStore, useValue: { isAuthenticated, logout: vi.fn() } }],
    });
    notifications = TestBed.inject(NotificationsStore);
    fixture = TestBed.createComponent(App);
    await fixture.whenStable();
  });

  it('contiene la navegación, el contenido principal con el router y los avisos', () => {
    expect(queryOne(fixture, 'app-navigation')).not.toBeNull();
    expect(queryOne(fixture, 'main.app-main router-outlet')).not.toBeNull();
    expect(queryOne(fixture, 'app-toast-container')).not.toBeNull();
  });

  it('sin sesión no muestra la barra de navegación', () => {
    expect(queryOne(fixture, 'nav')).toBeNull();
  });

  it('con sesión muestra la barra de navegación', async () => {
    isAuthenticated.set(true);
    await fixture.whenStable();

    expect(queryOne(fixture, 'nav')).not.toBeNull();
  });

  it('sin avisos no muestra ningún toast', () => {
    expect(queryAll(fixture, '.toast')).toHaveLength(0);
  });

  it('muestra los avisos del almacén de notificaciones', async () => {
    notifications.error('Algo ha fallado.');
    notifications.success('Guardado.');
    await fixture.whenStable();

    expect(queryAll(fixture, '.toast__message').map(textOf)).toEqual([
      'Algo ha fallado.',
      'Guardado.',
    ]);
  });

  it('al cerrar un aviso lo elimina del almacén', async () => {
    notifications.error('Algo ha fallado.');
    await fixture.whenStable();

    queryOne<HTMLButtonElement>(fixture, '.toast__close')?.click();
    await fixture.whenStable();

    expect(notifications.toasts()).toHaveLength(0);
    expect(queryAll(fixture, '.toast')).toHaveLength(0);
  });
});
