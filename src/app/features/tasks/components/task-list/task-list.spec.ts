import { registerLocaleData } from '@angular/common';
import { HttpTestingController, type TestRequest } from '@angular/common/http/testing';
import localeEs from '@angular/common/locales/es';
import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import type { Category } from '@core/models/category.model';
import { DueFilter } from '@core/models/due-filter.enum';
import { Priority } from '@core/models/priority.enum';
import type { Task } from '@core/models/task.model';
import type { TaskPage } from '@core/models/task-page.model';
import { TaskStatus } from '@core/models/task-status.enum';
import { CategoriesStore } from '@core/services/categories-store';
import { NotificationsStore } from '@core/services/notifications-store';
import {
  type SortDirection,
  TaskFiltersStore,
  type TaskSortField,
} from '@core/services/task-filters-store';
import { TasksStore } from '@core/services/tasks-store';
import { environment } from '@env/environment';
import { TaskFiltersPanel } from '@features/tasks/components/task-filters-panel/task-filters-panel';
import { TaskResultsList } from '@features/tasks/components/task-results-list/task-results-list';
import { findButton, queryAll, queryOne, textOf } from '../../../../../testing/dom';
import { buildCategoryListItem, buildTask } from '../../../../../testing/factories';
import { TaskList } from './task-list';

function page(items: Task[], overrides: Partial<TaskPage> = {}): TaskPage {
  return {
    items,
    total: items.length,
    page: 1,
    pageSize: 10,
    totalPages: items.length > 0 ? 1 : 0,
    ...overrides,
  };
}

describe('TaskList', () => {
  const tasksUrl = `${environment.apiUrl}/tasks`;

  const filters = {
    isReady: signal(true),
    searchTerm: signal(''),
    statusFilter: signal(TaskStatus.All),
    priorityFilter: signal<Priority | 'all'>('all'),
    categoryFilter: signal<number | 'all'>('all'),
    dueFilter: signal(DueFilter.All),
    sortField: signal<TaskSortField>('updatedAt'),
    sortDirection: signal<SortDirection>('desc'),
    reset: vi.fn(),
  };
  const userCategories = signal<Category[]>([]);
  const tasksStore = {
    complete: vi.fn<TasksStore['complete']>(),
    delete: vi.fn<TasksStore['delete']>(),
  };

  let fixture: ComponentFixture<TaskList>;
  let httpMock: HttpTestingController;
  let notifications: NotificationsStore;

  // Petición de lista pendiente. Se recuerda hasta que se responde, porque consultarla la retira
  // del controlador; las anuladas por una más reciente se descartan.
  let pending: TestRequest | null = null;

  function listRequest(): TestRequest {
    if (pending === null) {
      const active = httpMock.match((req) => req.url === tasksUrl).filter((req) => !req.cancelled);
      expect(active).toHaveLength(1);
      pending = active[0];
    }
    return pending;
  }

  async function tick(): Promise<void> {
    fixture.detectChanges();
    await new Promise<void>((resolve) => setTimeout(resolve));
    fixture.detectChanges();
  }

  async function respond(body: TaskPage): Promise<void> {
    listRequest().flush(body);
    pending = null;
    await tick();
  }

  async function render(): Promise<void> {
    fixture = TestBed.createComponent(TaskList);
    await tick();
  }

  const panel = () => fixture.debugElement.query(By.directive(TaskFiltersPanel)).componentInstance;
  const results = () => fixture.debugElement.query(By.directive(TaskResultsList)).componentInstance;
  const titles = () => queryAll(fixture, '.task-list-item h4').map(textOf);

  beforeAll(() => {
    registerLocaleData(localeEs);
  });

  beforeEach(() => {
    vi.resetAllMocks();
    pending = null;
    filters.isReady.set(true);
    filters.searchTerm.set('');
    filters.statusFilter.set(TaskStatus.All);
    filters.priorityFilter.set('all');
    filters.categoryFilter.set('all');
    filters.dueFilter.set(DueFilter.All);
    filters.sortField.set('updatedAt');
    filters.sortDirection.set('desc');
    userCategories.set([]);
    TestBed.configureTestingModule({
      providers: [
        { provide: TaskFiltersStore, useValue: filters },
        { provide: TasksStore, useValue: tasksStore },
        { provide: CategoriesStore, useValue: { userCategories } },
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
    notifications = TestBed.inject(NotificationsStore);
  });

  afterEach(() => {
    httpMock.verify();
  });

  describe('petición inicial', () => {
    it('pide la primera página con los filtros por defecto', async () => {
      await render();

      const { params } = listRequest().request;
      expect(Object.fromEntries(params.keys().map((key) => [key, params.get(key)]))).toEqual({
        status: 'all',
        priority: 'all',
        due: 'all',
        sort_by: 'updatedAt',
        order: 'desc',
        page: '1',
        page_size: '10',
      });
    });

    it('no pide nada hasta que los filtros del usuario están cargados', async () => {
      filters.isReady.set(false);

      await render();

      httpMock.expectNone(tasksUrl);
      expect(queryAll(fixture, '.skeleton-row')).toHaveLength(5);
    });

    it('cuando los filtros quedan listos hace la petición', async () => {
      filters.isReady.set(false);
      await render();

      filters.isReady.set(true);
      await tick();

      expect(listRequest().request.method).toBe('GET');
      await respond(page([]));
    });

    it('mientras llega la primera respuesta muestra el esqueleto', async () => {
      await render();

      expect(queryAll(fixture, '.skeleton-row')).toHaveLength(5);
      await respond(page([buildTask()]));
    });
  });

  describe('parámetros de la petición', () => {
    it('envía los filtros elegidos con los nombres del contrato de la API', async () => {
      filters.statusFilter.set(TaskStatus.Pending);
      filters.priorityFilter.set(Priority.High);
      filters.dueFilter.set(DueFilter.Overdue);
      filters.sortField.set('title');
      filters.sortDirection.set('asc');

      await render();

      const { params } = listRequest().request;
      expect(params.get('status')).toBe('pending');
      expect(params.get('priority')).toBe('high');
      expect(params.get('due')).toBe('overdue');
      expect(params.get('sort_by')).toBe('title');
      expect(params.get('order')).toBe('asc');
      await respond(page([]));
    });

    it('envía category_id solo si hay una categoría elegida', async () => {
      filters.categoryFilter.set(4);

      await render();

      expect(listRequest().request.params.get('category_id')).toBe('4');
      await respond(page([]));
    });

    it('no envía category_id con "todas"', async () => {
      await render();

      expect(listRequest().request.params.has('category_id')).toBe(false);
      await respond(page([]));
    });

    it('envía la búsqueda sin espacios sobrantes', async () => {
      filters.searchTerm.set('  informe ');

      await render();

      expect(listRequest().request.params.get('search')).toBe('informe');
      await respond(page([]));
    });

    it('no envía search si la búsqueda está vacía o solo tiene espacios', async () => {
      filters.searchTerm.set('   ');

      await render();

      expect(listRequest().request.params.has('search')).toBe(false);
      await respond(page([]));
    });

    it('espera a que el usuario deje de escribir antes de buscar', async () => {
      await render();
      await respond(page([]));

      filters.searchTerm.set('inf');
      await tick();
      httpMock.expectNone(tasksUrl);

      await new Promise<void>((resolve) => setTimeout(resolve, 400));
      await tick();

      expect(listRequest().request.params.get('search')).toBe('inf');
      await respond(page([]));
    });
  });

  describe('resultados', () => {
    it('muestra las tareas recibidas', async () => {
      await render();

      await respond(
        page([buildTask({ id: 1, title: 'Leer' }), buildTask({ id: 2, title: 'Escribir' })]),
      );

      expect(titles()).toEqual(['Leer', 'Escribir']);
      expect(queryOne(fixture, '.skeleton-row')).toBeNull();
    });

    it('pasa las categorías del usuario a la lista de resultados', async () => {
      userCategories.set([buildCategoryListItem({ id: 3, name: 'Estudios' })]);
      await render();

      await respond(page([buildTask({ categoryId: 3 })]));

      expect(textOf(queryOne(fixture, '.task-list-item-content p'))).toContain('Estudios');
    });

    it('sin tareas y sin filtros invita a crear la primera', async () => {
      await render();

      await respond(page([]));

      expect(textOf(queryOne(fixture, '.empty-state'))).toBe(
        'Todavía no tienes tareas. Crea la primera con el botón "Crear tarea".',
      );
    });

    it('sin resultados con filtros activos lo indica', async () => {
      filters.statusFilter.set(TaskStatus.Completed);
      await render();

      await respond(page([]));

      expect(textOf(queryOne(fixture, '.empty-state'))).toBe(
        'Ningún resultado coincide con la búsqueda o los filtros aplicados.',
      );
    });

    it.each([
      ['la búsqueda', () => filters.searchTerm.set('x')],
      ['el estado', () => filters.statusFilter.set(TaskStatus.Pending)],
      ['la prioridad', () => filters.priorityFilter.set(Priority.Low)],
      ['la categoría', () => filters.categoryFilter.set(2)],
      ['la fecha', () => filters.dueFilter.set(DueFilter.Today)],
    ])('%s cuenta como filtro activo', async (_name, apply) => {
      apply();
      await render();

      expect(panel().hasActiveFilters()).toBe(true);
      await respond(page([]));
    });

    it('el orden por sí solo no cuenta como filtro activo', async () => {
      filters.sortField.set('title');
      filters.sortDirection.set('asc');
      await render();

      expect(panel().hasActiveFilters()).toBe(false);
      await respond(page([]));
    });

    it('una búsqueda de solo espacios no cuenta como filtro activo', async () => {
      filters.searchTerm.set('   ');
      await render();

      expect(panel().hasActiveFilters()).toBe(false);
      await respond(page([]));
    });
  });

  describe('errores de carga', () => {
    it('si falla muestra un mensaje y permite reintentar', async () => {
      await render();
      listRequest().flush({ detail: 'x' }, { status: 500, statusText: 'Error' });
      pending = null;
      await tick();

      expect(textOf(queryOne(fixture, '.error-state p'))).toBe(
        'No se han podido cargar las tareas. Inténtalo de nuevo.',
      );

      findButton(fixture, 'Reintentar')?.click();
      await tick();
      await respond(page([buildTask({ title: 'Leer' })]));

      expect(titles()).toEqual(['Leer']);
      expect(queryOne(fixture, '.error-state')).toBeNull();
    });
  });

  describe('paginación', () => {
    const firstPage = () =>
      page([buildTask({ id: 1, title: 'Primera' })], { total: 25, totalPages: 3 });

    it('muestra la paginación si hay más de una página', async () => {
      await render();

      await respond(firstPage());

      expect(textOf(queryOne(fixture, '.pagination-current'))).toBe('Página 1 de 3');
    });

    it('al cambiar de página pide esa página y mientras tanto conserva la lista anterior', async () => {
      await render();
      await respond(firstPage());

      results().pageChanged.emit(2);
      await tick();

      expect(listRequest().request.params.get('page')).toBe('2');
      expect(titles()).toEqual(['Primera']);
      expect(queryOne(fixture, '.skeleton-row')).toBeNull();
      expect(queryOne(fixture, '.tasks-main')?.classList).toContain('tasks-main-loading');

      await respond(
        page([buildTask({ id: 2, title: 'Segunda' })], { page: 2, total: 25, totalPages: 3 }),
      );

      expect(titles()).toEqual(['Segunda']);
      expect(queryOne(fixture, '.tasks-main')?.classList).not.toContain('tasks-main-loading');
    });

    it('al cambiar un filtro vuelve a la primera página', async () => {
      await render();
      await respond(firstPage());
      results().pageChanged.emit(3);
      await tick();
      await respond(page([buildTask({ id: 3 })], { page: 3, total: 25, totalPages: 3 }));

      filters.statusFilter.set(TaskStatus.Pending);
      await tick();

      const { params } = listRequest().request;
      expect(params.get('page')).toBe('1');
      expect(params.get('status')).toBe('pending');
      await respond(page([]));
    });

    it('si la página actual ya no existe retrocede a la última', async () => {
      await render();
      await respond(firstPage());
      results().pageChanged.emit(3);
      await tick();

      await respond(page([], { page: 3, total: 11, totalPages: 2 }));

      expect(listRequest().request.params.get('page')).toBe('2');
      await respond(page([buildTask({ id: 9 })], { page: 2, total: 11, totalPages: 2 }));
    });
  });

  describe('filtros conectados al almacén', () => {
    beforeEach(async () => {
      await render();
      await respond(page([buildTask()]));
    });

    it('la búsqueda escrita se guarda en el almacén', () => {
      panel().searchChanged.emit('hola');

      expect(filters.searchTerm()).toBe('hola');
    });

    it('el estado elegido se guarda', () => {
      panel().statusChanged.emit(TaskStatus.Completed);

      expect(filters.statusFilter()).toBe(TaskStatus.Completed);
    });

    it('la prioridad elegida se guarda', () => {
      panel().priorityChanged.emit(Priority.High);

      expect(filters.priorityFilter()).toBe(Priority.High);
    });

    it('la categoría elegida se guarda', () => {
      panel().categoryChanged.emit(7);

      expect(filters.categoryFilter()).toBe(7);
    });

    it('el filtro de fecha elegido se guarda', () => {
      panel().dueChanged.emit(DueFilter.Upcoming);

      expect(filters.dueFilter()).toBe(DueFilter.Upcoming);
    });

    it('el campo de orden elegido se guarda', () => {
      panel().sortFieldChanged.emit('priority');

      expect(filters.sortField()).toBe('priority');
    });

    it('el botón de dirección alterna entre descendente y ascendente', () => {
      panel().sortDirectionToggled.emit();
      expect(filters.sortDirection()).toBe('asc');

      panel().sortDirectionToggled.emit();
      expect(filters.sortDirection()).toBe('desc');
    });

    it('"Limpiar filtros" reinicia el almacén', () => {
      panel().resetRequested.emit();

      expect(filters.reset).toHaveBeenCalledOnce();
    });
  });

  describe('completar una tarea', () => {
    beforeEach(async () => {
      await render();
      await respond(page([buildTask({ id: 4, title: 'Leer' })]));
    });

    it('la completa y vuelve a pedir la lista', async () => {
      tasksStore.complete.mockResolvedValue();

      results().completeRequested.emit(4);
      await tick();

      expect(tasksStore.complete).toHaveBeenCalledWith(4);
      await respond(page([]));
    });

    it('si falla avisa con el texto por defecto y no recarga', async () => {
      tasksStore.complete.mockRejectedValue(new Error('raro'));
      const error = vi.spyOn(notifications, 'error');

      results().completeRequested.emit(4);
      await tick();

      expect(error).toHaveBeenCalledWith(
        'No se ha podido completar la tarea. Inténtalo de nuevo más tarde.',
      );
      httpMock.expectNone(tasksUrl);
    });
  });

  describe('eliminar una tarea', () => {
    const task = buildTask({ id: 4, title: 'Leer' });
    const dialog = () => queryOne(fixture, 'app-confirm-dialog');

    beforeEach(async () => {
      await render();
      await respond(page([task]));
    });

    it('pide confirmación con el título de la tarea y no elimina todavía', async () => {
      results().deleteRequested.emit(task);
      await tick();

      expect(textOf(dialog())).toContain('Leer');
      expect(tasksStore.delete).not.toHaveBeenCalled();
    });

    it('al cancelar cierra el diálogo sin eliminar', async () => {
      results().deleteRequested.emit(task);
      await tick();

      findButton(fixture, 'Cancelar')?.click();
      await tick();

      expect(dialog()).toBeNull();
      expect(tasksStore.delete).not.toHaveBeenCalled();
    });

    it('al confirmar la elimina, cierra el diálogo y vuelve a pedir la lista', async () => {
      tasksStore.delete.mockResolvedValue();
      results().deleteRequested.emit(task);
      await tick();

      findButton(fixture, 'Confirmar')?.click();
      await tick();

      expect(tasksStore.delete).toHaveBeenCalledWith(4);
      expect(dialog()).toBeNull();
      await respond(page([]));
    });

    it('si falla avisa con el texto por defecto y no recarga', async () => {
      tasksStore.delete.mockRejectedValue(new Error('raro'));
      const error = vi.spyOn(notifications, 'error');
      results().deleteRequested.emit(task);
      await tick();

      findButton(fixture, 'Confirmar')?.click();
      await tick();

      expect(error).toHaveBeenCalledWith(
        'No se ha podido eliminar la tarea. Inténtalo de nuevo más tarde.',
      );
      httpMock.expectNone(tasksUrl);
    });
  });
});
