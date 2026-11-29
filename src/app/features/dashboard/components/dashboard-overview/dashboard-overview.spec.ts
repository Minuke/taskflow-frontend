import { registerLocaleData } from '@angular/common';
import { HttpTestingController } from '@angular/common/http/testing';
import localeEs from '@angular/common/locales/es';
import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { Dashboard } from '@core/models/dashboard.model';
import { CategoriesStore } from '@core/services/categories-store';
import { environment } from '@env/environment';
import { findButton, queryAll, queryOne, settle, textOf } from '../../../../../testing/dom';
import {
  buildCategoryListItem,
  buildDashboardStats,
  buildTask,
} from '../../../../../testing/factories';
import { DashboardOverview } from './dashboard-overview';

describe('DashboardOverview', () => {
  const url = `${environment.apiUrl}/dashboard`;
  const userCategories = signal([buildCategoryListItem({ id: 3, name: 'Estudios' })]);

  let fixture: ComponentFixture<DashboardOverview>;
  let httpMock: HttpTestingController;

  function dashboard(overrides: Partial<Dashboard> = {}): Dashboard {
    return {
      summary: buildDashboardStats({ total: 5 }),
      upcoming: [buildTask({ id: 1, title: 'Próxima', dueDate: '2026-05-20', categoryId: 3 })],
      priority: [buildTask({ id: 2, title: 'Urgente' })],
      recent: [buildTask({ id: 3, title: 'Reciente' })],
      ...overrides,
    };
  }

  async function load(data: Dashboard): Promise<void> {
    httpMock.expectOne(url).flush(data);
    await settle(fixture);
  }

  const columns = () => queryOne(fixture, '.dashboard-columns');
  const sectionTitles = () => queryAll(fixture, '.dashboard-section h3').map(textOf);

  beforeAll(() => {
    registerLocaleData(localeEs);
  });

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: CategoriesStore, useValue: { userCategories } }],
    });
    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(DashboardOverview);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('pide el resumen al backend y mientras tanto muestra el esqueleto', () => {
    const req = httpMock.expectOne(url);

    expect(req.request.method).toBe('GET');
    expect(queryAll(fixture, '.skeleton-row')).toHaveLength(3);
    expect(queryOne(fixture, 'app-dashboard-summary')).toBeNull();
  });

  it('muestra siempre el título y la descripción', async () => {
    await load(dashboard());

    expect(textOf(queryOne(fixture, 'h2'))).toBe('Dashboard');
    expect(textOf(queryOne(fixture, '.page-header p'))).toBe(
      'Resumen de tu actividad en TaskFlow.',
    );
  });

  describe('usuario sin tareas', () => {
    beforeEach(async () => {
      await load(
        dashboard({
          summary: buildDashboardStats({ total: 0 }),
          upcoming: [],
          priority: [],
          recent: [],
        }),
      );
    });

    it('muestra el estado vacío y nada más', () => {
      expect(queryOne(fixture, 'app-dashboard-empty-state')).not.toBeNull();
      expect(queryOne(fixture, 'app-dashboard-summary')).toBeNull();
      expect(columns()).toBeNull();
    });

    it('no ofrece "Ver todas las tareas"', () => {
      expect(queryOne(fixture, '.page-header a')).toBeNull();
    });
  });

  describe('usuario con tareas', () => {
    it('muestra el resumen y el enlace a todas las tareas', async () => {
      await load(dashboard({ summary: buildDashboardStats({ total: 5 }) }));

      expect(queryOne(fixture, 'app-dashboard-summary')).not.toBeNull();
      expect(queryOne(fixture, 'app-dashboard-empty-state')).toBeNull();
      const link = queryOne<HTMLAnchorElement>(fixture, '.page-header a');
      expect(textOf(link)).toBe('Ver todas las tareas');
      expect(link?.getAttribute('href')).toBe('/tasks');
    });

    it('con próximas, prioritarias y recientes muestra tres columnas', async () => {
      await load(dashboard());

      expect(sectionTitles()).toEqual([
        'Próximas tareas',
        'Tareas prioritarias',
        'Tareas recientes',
      ]);
      expect(columns()?.classList).toContain('dashboard-columns-3');
      expect(columns()?.classList).not.toContain('dashboard-columns-2');
    });

    it('sin próximas muestra dos columnas', async () => {
      await load(dashboard({ upcoming: [] }));

      expect(sectionTitles()).toEqual(['Tareas prioritarias', 'Tareas recientes']);
      expect(columns()?.classList).toContain('dashboard-columns-2');
      expect(columns()?.classList).not.toContain('dashboard-columns-3');
    });

    it('sin prioritarias muestra dos columnas', async () => {
      await load(dashboard({ priority: [] }));

      expect(sectionTitles()).toEqual(['Próximas tareas', 'Tareas recientes']);
      expect(columns()?.classList).toContain('dashboard-columns-2');
    });

    it('sin próximas ni prioritarias muestra solo las recientes, sin clase de varias columnas', async () => {
      await load(dashboard({ upcoming: [], priority: [] }));

      expect(sectionTitles()).toEqual(['Tareas recientes']);
      expect(columns()?.classList).not.toContain('dashboard-columns-2');
      expect(columns()?.classList).not.toContain('dashboard-columns-3');
    });

    it('pasa las tareas de cada bloque a su componente', async () => {
      await load(dashboard());

      expect(textOf(queryOne(fixture, 'app-upcoming-tasks .dashboard-task-title'))).toBe('Próxima');
      expect(textOf(queryOne(fixture, 'app-priority-tasks .dashboard-task-title'))).toBe('Urgente');
      expect(textOf(queryOne(fixture, 'app-recent-tasks .dashboard-task-title'))).toBe('Reciente');
    });

    it('pasa las categorías del usuario para mostrar sus nombres', async () => {
      await load(dashboard());

      expect(textOf(queryOne(fixture, 'app-upcoming-tasks .dashboard-task-meta'))).toContain(
        'Estudios',
      );
    });
  });

  describe('error de carga', () => {
    it('muestra un mensaje y permite reintentar', async () => {
      httpMock.expectOne(url).flush({ detail: 'x' }, { status: 500, statusText: 'Error' });
      await settle(fixture);

      expect(textOf(queryOne(fixture, '.error-state p'))).toBe(
        'No se ha podido cargar el dashboard. Inténtalo de nuevo.',
      );
      expect(queryOne(fixture, 'app-dashboard-summary')).toBeNull();

      findButton(fixture, 'Reintentar')?.click();
      fixture.detectChanges();
      await load(dashboard());

      expect(queryOne(fixture, '.error-state')).toBeNull();
      expect(queryOne(fixture, 'app-dashboard-summary')).not.toBeNull();
    });
  });
});
