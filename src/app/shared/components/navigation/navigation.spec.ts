import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthStore } from '@core/services/auth-store';
import { NotificationsStore } from '@core/services/notifications-store';
import { clickButton, queryAll, queryOne, textOf } from '../../../../testing/dom';
import { Navigation } from './navigation';

describe('Navigation', () => {
  const isAuthenticated = signal(false);
  const authStore = { isAuthenticated, logout: vi.fn<AuthStore['logout']>() };

  let fixture: ComponentFixture<Navigation>;
  let router: Router;
  let notifications: NotificationsStore;

  const dialog = () => queryOne(fixture, 'app-confirm-dialog');
  const menu = () => queryOne(fixture, '.navbar-menu');
  const toggle = () => queryOne<HTMLButtonElement>(fixture, '.navbar-toggle');

  async function render(authenticated: boolean): Promise<void> {
    isAuthenticated.set(authenticated);
    fixture = TestBed.createComponent(Navigation);
    await fixture.whenStable();
  }

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [{ provide: AuthStore, useValue: authStore }],
    });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    // Los enlaces (routerLink) navegan con navigateByUrl; en el test no hay rutas reales.
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    notifications = TestBed.inject(NotificationsStore);
  });

  describe('sin sesión', () => {
    it('no muestra la barra de navegación', async () => {
      await render(false);

      expect(queryOne(fixture, 'nav')).toBeNull();
    });
  });

  describe('con sesión', () => {
    beforeEach(async () => {
      await render(true);
    });

    it('muestra el logo y los enlaces a Dashboard, Tareas y Categorías', () => {
      expect(textOf(queryOne(fixture, '.navbar-logo'))).toBe('TaskFlow');

      const links = queryAll<HTMLAnchorElement>(fixture, '.navbar-menu a');
      expect(links.map((link) => [textOf(link), link.getAttribute('href')])).toEqual([
        ['Dashboard', '/dashboard'],
        ['Tareas', '/tasks'],
        ['Categorías', '/categories'],
      ]);
    });

    it('muestra el botón de cerrar sesión', () => {
      expect(queryAll(fixture, '.navbar-menu button').map(textOf)).toEqual(['Cerrar sesión']);
    });

    describe('menú móvil', () => {
      it('empieza cerrado', () => {
        expect(toggle()?.getAttribute('aria-expanded')).toBe('false');
        expect(menu()?.classList.contains('navbar-menu-open')).toBe(false);
      });

      it('el botón hamburguesa lo abre y lo cierra', async () => {
        toggle()?.click();
        await fixture.whenStable();
        expect(toggle()?.getAttribute('aria-expanded')).toBe('true');
        expect(menu()?.classList.contains('navbar-menu-open')).toBe(true);

        toggle()?.click();
        await fixture.whenStable();
        expect(toggle()?.getAttribute('aria-expanded')).toBe('false');
        expect(menu()?.classList.contains('navbar-menu-open')).toBe(false);
      });

      it('se cierra al pulsar un enlace', async () => {
        toggle()?.click();
        await fixture.whenStable();

        queryAll<HTMLAnchorElement>(fixture, '.navbar-menu a')[1].click();
        await fixture.whenStable();

        expect(menu()?.classList.contains('navbar-menu-open')).toBe(false);
      });
    });

    describe('cerrar sesión', () => {
      it('no pregunta nada hasta que se pulsa el botón', () => {
        expect(dialog()).toBeNull();
      });

      it('al pulsar el botón pide confirmación y cierra el menú', async () => {
        toggle()?.click();
        await fixture.whenStable();

        await clickButton(fixture, 'Cerrar sesión');

        expect(textOf(queryOne(fixture, 'app-confirm-dialog h3'))).toBe('Cerrar sesión');
        expect(textOf(queryOne(fixture, 'app-confirm-dialog p'))).toBe(
          '¿Seguro que quieres cerrar sesión?',
        );
        expect(menu()?.classList.contains('navbar-menu-open')).toBe(false);
        expect(authStore.logout).not.toHaveBeenCalled();
      });

      it('al cancelar se cierra el diálogo y no se cierra la sesión', async () => {
        await clickButton(fixture, 'Cerrar sesión');

        await clickButton(fixture, 'Cancelar');

        expect(dialog()).toBeNull();
        expect(authStore.logout).not.toHaveBeenCalled();
        expect(router.navigate).not.toHaveBeenCalled();
      });

      it('al confirmar cierra la sesión y lleva a /login', async () => {
        authStore.logout.mockResolvedValue();
        await clickButton(fixture, 'Cerrar sesión');

        await clickButton(fixture, 'Confirmar');

        expect(authStore.logout).toHaveBeenCalledOnce();
        expect(router.navigate).toHaveBeenCalledWith(['/login']);
        expect(dialog()).toBeNull();
        expect(notifications.toasts()).toEqual([]);
      });

      it('si falla, avisa con el mensaje del servidor y no redirige', async () => {
        authStore.logout.mockRejectedValue(
          new HttpErrorResponse({ status: 409, error: { detail: 'No se pudo cerrar.' } }),
        );
        await clickButton(fixture, 'Cerrar sesión');

        await clickButton(fixture, 'Confirmar');

        expect(router.navigate).not.toHaveBeenCalled();
        expect(notifications.toasts().map((toast) => [toast.type, toast.message])).toEqual([
          ['error', 'No se pudo cerrar.'],
        ]);
        expect(dialog()).toBeNull();
      });

      it('si falla sin detalle, usa el texto por defecto', async () => {
        authStore.logout.mockRejectedValue(new Error('raro'));
        await clickButton(fixture, 'Cerrar sesión');

        await clickButton(fixture, 'Confirmar');

        expect(notifications.toasts().map((toast) => toast.message)).toEqual([
          'No se ha podido cerrar la sesión. Inténtalo de nuevo.',
        ]);
      });
    });
  });

  describe('cuando la sesión termina', () => {
    it('la barra desaparece', async () => {
      await render(true);

      isAuthenticated.set(false);
      await fixture.whenStable();

      expect(queryOne(fixture, 'nav')).toBeNull();
    });
  });
});
