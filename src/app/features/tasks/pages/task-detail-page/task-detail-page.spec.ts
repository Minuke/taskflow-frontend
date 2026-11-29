import { Location, registerLocaleData } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { HttpTestingController } from '@angular/common/http/testing';
import localeEs from '@angular/common/locales/es';
import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Priority } from '@core/models/priority.enum';
import type { Task } from '@core/models/task.model';
import { CategoriesStore } from '@core/services/categories-store';
import { NotificationsStore } from '@core/services/notifications-store';
import { TasksStore } from '@core/services/tasks-store';
import { environment } from '@env/environment';
import {
  clickButton,
  findButton,
  queryAll,
  queryOne,
  settle,
  textOf,
} from '../../../../../testing/dom';
import { buildCategoryListItem, buildTask } from '../../../../../testing/factories';
import { TaskDetailPage } from './task-detail-page';

describe('TaskDetailPage', () => {
  const url = `${environment.apiUrl}/tasks/5`;
  const location = { back: vi.fn() };
  const tasksStore = {
    complete: vi.fn<TasksStore['complete']>(),
    delete: vi.fn<TasksStore['delete']>(),
  };
  const userCategories = signal([buildCategoryListItem({ id: 3, name: 'Estudios' })]);

  let fixture: ComponentFixture<TaskDetailPage>;
  let httpMock: HttpTestingController;
  let router: Router;
  let notifications: NotificationsStore;

  async function load(overrides: Partial<Task> = {}): Promise<void> {
    httpMock.expectOne(url).flush(buildTask({ id: 5, title: 'Preparar informe', ...overrides }));
    await settle(fixture);
  }

  const meta = () => textOf(queryOne(fixture, '.detail-meta'));
  const actionLabels = () => queryAll(fixture, '.detail-actions > *').map(textOf);

  beforeAll(() => {
    registerLocaleData(localeEs);
  });

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [
        { provide: Location, useValue: location },
        { provide: TasksStore, useValue: tasksStore },
        { provide: CategoriesStore, useValue: { userCategories } },
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    notifications = TestBed.inject(NotificationsStore);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(TaskDetailPage);
    fixture.componentRef.setInput('id', '5');
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('pide la tarea indicada en la ruta y mientras tanto muestra el esqueleto', () => {
    const req = httpMock.expectOne(url);

    expect(req.request.method).toBe('GET');
    expect(queryAll(fixture, '.skeleton-row')).toHaveLength(3);
  });

  describe('contenido', () => {
    it('muestra título, categoría, prioridad y estado', async () => {
      await load({ categoryId: 3, priority: Priority.Low });

      expect(textOf(queryOne(fixture, 'h2'))).toBe('Preparar informe');
      expect(meta()).toBe('Estudios · Baja · Pendiente');
    });

    it('una tarea sin categoría muestra "Sin categoría"', async () => {
      await load({ categoryId: null });

      expect(meta()).toContain('Sin categoría');
    });

    it('una tarea completada muestra "Completada"', async () => {
      await load({ completed: true });

      expect(meta()).toContain('Completada');
    });

    it('muestra la insignia "Prioritaria" solo en tareas altas pendientes', async () => {
      await load({ priority: Priority.High });

      expect(meta()).toContain('⭐ Prioritaria');
    });

    it('no muestra la insignia si la tarea alta está completada', async () => {
      await load({ priority: Priority.High, completed: true });

      expect(meta()).not.toContain('Prioritaria');
    });

    it('no muestra la insignia si la prioridad no es alta', async () => {
      await load({ priority: Priority.Medium });

      expect(queryOne(fixture, '.priority-badge')).toBeNull();
    });

    it('muestra las horas estimadas', async () => {
      await load({ estimatedHours: 2.5 });

      expect(queryAll(fixture, '.detail-page > p').map(textOf)).toContain('Horas estimadas: 2.5');
    });

    it('muestra la fecha límite y la descripción si existen', async () => {
      await load({ dueDate: '2026-05-20', description: 'Revisar cifras' });

      const paragraphs = queryAll(fixture, '.detail-page > p').map(textOf);
      expect(paragraphs).toContain('Fecha límite: 20 Mayo 2026');
      expect(paragraphs).toContain('Revisar cifras');
    });

    it('no muestra fecha límite ni descripción si no existen', async () => {
      await load({ dueDate: null, description: null });

      const paragraphs = queryAll(fixture, '.detail-page > p').map(textOf);
      expect(paragraphs.some((text) => text.startsWith('Fecha límite'))).toBe(false);
      expect(paragraphs).toHaveLength(3); // meta, horas y fechas de creación
    });

    it('muestra las fechas de creación y modificación', async () => {
      await load({ createdAt: '2026-03-15T12:00:00Z', updatedAt: '2026-04-20T12:00:00Z' });

      expect(textOf(queryOne(fixture, '.detail-dates'))).toBe(
        'Creada: 15 Marzo 2026 · Modificada: 20 Abril 2026',
      );
    });
  });

  describe('imagen', () => {
    it('muestra la imagen con la URL del backend', async () => {
      await load({ image: 'uploads/foto.png' });

      const img = queryOne<HTMLImageElement>(fixture, '.detail-image');
      expect(img?.getAttribute('src')).toContain('uploads/foto.png');
      expect(img?.getAttribute('alt')).toBe('Imagen de la tarea');
    });

    it('sin imagen no muestra ninguna', async () => {
      await load({ image: null });

      expect(queryOne(fixture, '.detail-image')).toBeNull();
    });
  });

  describe('acciones', () => {
    it('una tarea pendiente ofrece Editar, Completar y Eliminar', async () => {
      await load({ completed: false });

      expect(actionLabels()).toEqual(['Editar', 'Completar', 'Eliminar']);
    });

    it('una tarea completada solo ofrece Eliminar', async () => {
      await load({ completed: true });

      expect(actionLabels()).toEqual(['Eliminar']);
    });

    it('"Editar" enlaza a la edición recordando a dónde volver', async () => {
      await load();
      fixture.componentRef.setInput('returnTo', '/categories/3');
      await settle(fixture);

      const href = new URL(
        queryOne<HTMLAnchorElement>(fixture, '.detail-actions a')?.getAttribute('href') ?? '',
        'http://x',
      );
      expect(href.pathname).toBe('/tasks/5/edit');
      expect(href.searchParams.get('returnTo')).toBe('/categories/3');
    });

    it('"Editar" sin returnTo vuelve por defecto a la lista de tareas', async () => {
      await load();

      const href = new URL(
        queryOne<HTMLAnchorElement>(fixture, '.detail-actions a')?.getAttribute('href') ?? '',
        'http://x',
      );
      expect(href.searchParams.get('returnTo')).toBe('/tasks');
    });

    it('"Volver atrás" vuelve a la página anterior', async () => {
      await load();

      await clickButton(fixture, '← Volver atrás');

      expect(location.back).toHaveBeenCalledOnce();
    });
  });

  describe('completar', () => {
    it('completa la tarea y vuelve a la lista', async () => {
      tasksStore.complete.mockResolvedValue();
      await load();

      await clickButton(fixture, 'Completar');

      expect(tasksStore.complete).toHaveBeenCalledWith(5);
      expect(router.navigateByUrl).toHaveBeenCalledWith('/tasks');
    });

    it('vuelve a la ruta indicada en returnTo', async () => {
      tasksStore.complete.mockResolvedValue();
      fixture.componentRef.setInput('returnTo', '/categories/3');
      await load();

      await clickButton(fixture, 'Completar');

      expect(router.navigateByUrl).toHaveBeenCalledWith('/categories/3');
    });

    it('si falla muestra un aviso con el motivo y no navega', async () => {
      tasksStore.complete.mockRejectedValue(
        new HttpErrorResponse({ status: 409, error: { detail: 'La tarea ya está completada.' } }),
      );
      const error = vi.spyOn(notifications, 'error');
      await load();

      await clickButton(fixture, 'Completar');

      expect(error).toHaveBeenCalledWith('La tarea ya está completada.');
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });

    it('si falla sin motivo muestra el texto por defecto', async () => {
      tasksStore.complete.mockRejectedValue(new Error('raro'));
      const error = vi.spyOn(notifications, 'error');
      await load();

      await clickButton(fixture, 'Completar');

      expect(error).toHaveBeenCalledWith(
        'No se ha podido completar la tarea. Inténtalo de nuevo más tarde.',
      );
    });
  });

  describe('eliminar', () => {
    const dialog = () => queryOne(fixture, 'app-confirm-dialog');

    it('pide confirmación antes de eliminar y no elimina todavía', async () => {
      await load();

      await clickButton(fixture, 'Eliminar');

      expect(textOf(dialog())).toContain('Preparar informe');
      expect(tasksStore.delete).not.toHaveBeenCalled();
    });

    it('al cancelar cierra el diálogo sin eliminar', async () => {
      await load();
      await clickButton(fixture, 'Eliminar');

      await clickButton(fixture, 'Cancelar');

      expect(dialog()).toBeNull();
      expect(tasksStore.delete).not.toHaveBeenCalled();
    });

    it('al confirmar elimina la tarea y vuelve a la lista', async () => {
      tasksStore.delete.mockResolvedValue();
      await load();
      await clickButton(fixture, 'Eliminar');

      await clickButton(fixture, 'Confirmar');

      expect(tasksStore.delete).toHaveBeenCalledWith(5);
      expect(router.navigateByUrl).toHaveBeenCalledWith('/tasks');
      expect(dialog()).toBeNull();
    });

    it('si falla muestra un aviso y no navega', async () => {
      tasksStore.delete.mockRejectedValue(new Error('raro'));
      const error = vi.spyOn(notifications, 'error');
      await load();
      await clickButton(fixture, 'Eliminar');

      await clickButton(fixture, 'Confirmar');

      expect(error).toHaveBeenCalledWith(
        'No se ha podido eliminar la tarea. Inténtalo de nuevo más tarde.',
      );
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });
  });

  describe('errores de carga', () => {
    it('un 404 indica que la tarea no existe', async () => {
      httpMock.expectOne(url).flush({ detail: 'x' }, { status: 404, statusText: 'Not Found' });
      await settle(fixture);

      expect(textOf(queryOne(fixture, '.empty-state'))).toBe(
        'Esta tarea no existe o no tienes acceso a ella.',
      );
    });

    it('otro error muestra un mensaje y permite reintentar', async () => {
      httpMock.expectOne(url).flush({ detail: 'x' }, { status: 500, statusText: 'Error' });
      await settle(fixture);

      expect(textOf(queryOne(fixture, '.error-state p'))).toBe(
        'No se ha podido cargar la tarea. Inténtalo de nuevo.',
      );

      findButton(fixture, 'Reintentar')?.click();
      fixture.detectChanges();
      httpMock.expectOne(url).flush(buildTask({ id: 5, title: 'Preparar informe' }));
      await settle(fixture);

      expect(textOf(queryOne(fixture, 'h2'))).toBe('Preparar informe');
    });
  });
});
