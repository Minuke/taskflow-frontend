import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type Route, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { authGuard } from '@core/guards/auth-guard';
import { AuthStore } from '@core/services/auth-store';
import { routes } from './app.routes';
import { LoginPage } from './features/auth/pages/login-page/login-page';
import { RegisterPage } from './features/auth/pages/register-page/register-page';
import { CategoriesPage } from './features/categories/pages/categories-page/categories-page';
import { CategoryDetailPage } from './features/categories/pages/category-detail-page/category-detail-page';
import { CategoryEditPage } from './features/categories/pages/category-edit-page/category-edit-page';
import { CategoryFormPage } from './features/categories/pages/category-form-page/category-form-page';
import { DashboardPage } from './features/dashboard/pages/dashboard-page/dashboard-page';
import { TaskDetailPage } from './features/tasks/pages/task-detail-page/task-detail-page';
import { TaskEditPage } from './features/tasks/pages/task-edit-page/task-edit-page';
import { TaskFormPage } from './features/tasks/pages/task-form-page/task-form-page';
import { TasksPage } from './features/tasks/pages/tasks-page/tasks-page';

describe('routes', () => {
  const byPath = (path: string): Route => {
    const route = routes.find((candidate) => candidate.path === path);
    if (!route) {
      throw new Error(`No existe la ruta "${path}".`);
    }
    return route;
  };

  describe('páginas', () => {
    it.each([
      ['dashboard', DashboardPage],
      ['tasks', TasksPage],
      ['tasks/new', TaskFormPage],
      ['tasks/:id/edit', TaskEditPage],
      ['tasks/:id', TaskDetailPage],
      ['categories', CategoriesPage],
      ['categories/new', CategoryFormPage],
      ['categories/:id/edit', CategoryEditPage],
      ['categories/:id', CategoryDetailPage],
      ['login', LoginPage],
      ['register', RegisterPage],
    ])('"%s" carga su página bajo demanda', async (path, page) => {
      const loaded = await (byPath(path).loadComponent as () => Promise<unknown>)();

      expect(loaded).toBe(page);
    });
  });

  describe('protección', () => {
    it.each([
      'dashboard',
      'tasks',
      'tasks/new',
      'tasks/:id/edit',
      'tasks/:id',
      'categories',
      'categories/new',
      'categories/:id/edit',
      'categories/:id',
    ])('"%s" exige sesión iniciada', (path) => {
      expect(byPath(path).canActivate).toEqual([authGuard]);
    });

    it.each(['login', 'register'])('"%s" es pública', (path) => {
      expect(byPath(path).canActivate).toBeUndefined();
    });
  });

  describe('orden de rutas', () => {
    const paths = routes.map((route) => route.path);

    it('"tasks/new" va antes que "tasks/:id" para que no se confunda con un id', () => {
      expect(paths.indexOf('tasks/new')).toBeLessThan(paths.indexOf('tasks/:id'));
    });

    it('"categories/new" va antes que "categories/:id"', () => {
      expect(paths.indexOf('categories/new')).toBeLessThan(paths.indexOf('categories/:id'));
    });

    it('el comodín va al final', () => {
      expect(paths.at(-1)).toBe('**');
    });
  });

  describe('redirecciones', () => {
    @Component({ template: '' })
    class Stub {}

    const isAuthenticated = { value: false };

    async function navigate(url: string): Promise<string> {
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl(url);
      return TestBed.inject(Router).url;
    }

    beforeEach(() => {
      isAuthenticated.value = false;
      TestBed.configureTestingModule({
        providers: [
          { provide: AuthStore, useValue: { isAuthenticated: () => isAuthenticated.value } },
        ],
      });
      // Las rutas reales con páginas sustituidas: solo interesa la lógica de redirección y guardia.
      TestBed.inject(Router).resetConfig(
        routes.map((route) =>
          route.loadComponent ? { ...route, loadComponent: () => Stub } : route,
        ),
      );
    });

    it('la raíz redirige al dashboard', async () => {
      isAuthenticated.value = true;

      expect(await navigate('/')).toBe('/dashboard');
    });

    it('una ruta desconocida redirige al dashboard', async () => {
      isAuthenticated.value = true;

      expect(await navigate('/no-existe')).toBe('/dashboard');
    });

    it('sin sesión, una ruta protegida redirige al login', async () => {
      expect(await navigate('/tasks/5')).toBe('/login');
    });

    it('con sesión, una ruta protegida se abre', async () => {
      isAuthenticated.value = true;

      expect(await navigate('/tasks/5')).toBe('/tasks/5');
    });

    it.each(['/login', '/register'])('sin sesión, %s se abre', async (url) => {
      expect(await navigate(url)).toBe(url);
    });
  });
});
