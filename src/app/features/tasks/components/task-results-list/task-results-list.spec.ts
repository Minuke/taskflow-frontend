import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { Category } from '@core/models/category.model';
import { Priority } from '@core/models/priority.enum';
import type { Task } from '@core/models/task.model';
import { clickButton, queryAll, queryOne, textOf } from '../../../../../testing/dom';
import { buildCategory, buildTask } from '../../../../../testing/factories';
import { TaskResultsList } from './task-results-list';

describe('TaskResultsList', () => {
  const PAST = '2000-01-01';
  const FUTURE = '2999-12-31';

  let fixture: ComponentFixture<TaskResultsList>;

  async function render(
    tasks: Task[],
    options: {
      categories?: Category[];
      totalItems?: number;
      pageSize?: number;
      currentPage?: number;
    } = {},
  ): Promise<void> {
    fixture = TestBed.createComponent(TaskResultsList);
    fixture.componentRef.setInput('tasks', tasks);
    fixture.componentRef.setInput('categories', options.categories ?? []);
    fixture.componentRef.setInput('totalItems', options.totalItems ?? tasks.length);
    fixture.componentRef.setInput('pageSize', options.pageSize ?? 10);
    fixture.componentRef.setInput('currentPage', options.currentPage ?? 1);
    await fixture.whenStable();
  }

  const items = () => queryAll(fixture, '.task-list-item');
  const firstItem = () => items()[0];

  beforeAll(() => {
    registerLocaleData(localeEs);
  });

  it('muestra una fila por tarea con su título', async () => {
    await render([buildTask({ id: 1, title: 'Leer' }), buildTask({ id: 2, title: 'Escribir' })]);

    expect(queryAll(fixture, 'h4').map(textOf)).toEqual(['Leer', 'Escribir']);
  });

  it('muestra categoría, prioridad y estado de la tarea', async () => {
    await render([buildTask({ categoryId: 3, priority: Priority.Low })], {
      categories: [buildCategory({ id: 3, name: 'Estudios' })],
    });

    expect(textOf(firstItem().querySelector('.task-list-item-content p'))).toBe(
      'Estudios · Baja · Pendiente',
    );
  });

  it('una tarea sin categoría muestra "Sin categoría"', async () => {
    await render([buildTask({ categoryId: null })]);

    expect(textOf(firstItem().querySelector('.task-list-item-content p'))).toContain(
      'Sin categoría',
    );
  });

  it('enlaza al detalle de la tarea con una etiqueta accesible', async () => {
    await render([buildTask({ id: 7, title: 'Leer' })]);

    const link = firstItem().querySelector('.stretched-link');
    expect(link?.getAttribute('href')).toBe('/tasks/7');
    expect(link?.getAttribute('aria-label')).toBe('Ver Leer');
  });

  describe('fecha de vencimiento', () => {
    it('muestra "Vence" si la tarea tiene fecha y está pendiente', async () => {
      await render([buildTask({ dueDate: FUTURE })]);

      expect(textOf(firstItem())).toContain('Vence:');
    });

    it('no la muestra si no tiene fecha', async () => {
      await render([buildTask({ dueDate: null })]);

      expect(textOf(firstItem())).not.toContain('Vence:');
    });

    it('no la muestra si la tarea está completada', async () => {
      await render([buildTask({ dueDate: FUTURE, completed: true })]);

      expect(textOf(firstItem())).not.toContain('Vence:');
    });

    it('marca como vencida una tarea con fecha pasada', async () => {
      await render([buildTask({ dueDate: PAST })]);

      expect(firstItem().classList).toContain('task-list-item-overdue');
    });

    it('no marca como vencida una tarea con fecha futura ni sin fecha', async () => {
      await render([buildTask({ id: 1, dueDate: FUTURE }), buildTask({ id: 2, dueDate: null })]);

      expect(items().map((item) => item.classList.contains('task-list-item-overdue'))).toEqual([
        false,
        false,
      ]);
    });
  });

  describe('tareas completadas', () => {
    it('se marcan como completadas y muestran "Completada"', async () => {
      await render([buildTask({ completed: true })]);

      expect(firstItem().classList).toContain('task-list-item-completed');
      expect(textOf(firstItem().querySelector('.task-list-item-content p'))).toContain(
        'Completada',
      );
    });

    it('solo ofrecen "Eliminar", sin "Editar" ni "Completar"', async () => {
      await render([buildTask({ completed: true })]);

      expect(Array.from(firstItem().querySelectorAll('button')).map(textOf)).toEqual(['Eliminar']);
      expect(firstItem().querySelector('a.btn')).toBeNull();
    });
  });

  describe('tareas pendientes', () => {
    it('ofrecen "Editar" (enlace), "Completar" y "Eliminar"', async () => {
      await render([buildTask({ id: 4 })]);

      expect(firstItem().querySelector('a.btn')?.getAttribute('href')).toBe('/tasks/4/edit');
      expect(Array.from(firstItem().querySelectorAll('button')).map(textOf)).toEqual([
        'Completar',
        'Eliminar',
      ]);
    });

    it('"Completar" emite el id de la tarea', async () => {
      await render([buildTask({ id: 4 })]);
      const emitted = vi.fn();
      fixture.componentInstance.completeRequested.subscribe(emitted);

      await clickButton(fixture, 'Completar');

      expect(emitted).toHaveBeenCalledExactlyOnceWith(4);
    });

    it('"Eliminar" emite la tarea completa', async () => {
      const task = buildTask({ id: 4 });
      await render([task]);
      const emitted = vi.fn();
      fixture.componentInstance.deleteRequested.subscribe(emitted);

      await clickButton(fixture, 'Eliminar');

      expect(emitted).toHaveBeenCalledExactlyOnceWith(task);
    });
  });

  describe('insignia de prioritaria', () => {
    it('aparece en una tarea de prioridad alta pendiente', async () => {
      await render([buildTask({ priority: Priority.High })]);

      expect(textOf(queryOne(fixture, '.priority-badge'))).toBe('⭐ Prioritaria');
    });

    it('no aparece si la prioridad no es alta', async () => {
      await render([buildTask({ priority: Priority.Medium })]);

      expect(queryOne(fixture, '.priority-badge')).toBeNull();
    });

    it('no aparece si la tarea de prioridad alta está completada', async () => {
      await render([buildTask({ priority: Priority.High, completed: true })]);

      expect(queryOne(fixture, '.priority-badge')).toBeNull();
    });
  });

  describe('paginación', () => {
    it('no se muestra si todo cabe en una página', async () => {
      await render([buildTask()], { totalItems: 10, pageSize: 10 });

      expect(queryOne(fixture, 'app-pagination')).toBeNull();
    });

    it('se muestra si hay más elementos que el tamaño de página', async () => {
      await render([buildTask()], { totalItems: 11, pageSize: 10, currentPage: 2 });

      expect(textOf(queryOne(fixture, '.pagination-current'))).toBe('Página 2 de 2');
    });

    it('reemite la página elegida', async () => {
      await render([buildTask()], { totalItems: 25, pageSize: 10, currentPage: 2 });
      const emitted = vi.fn();
      fixture.componentInstance.pageChanged.subscribe(emitted);

      await clickButton(fixture, 'Siguiente');

      expect(emitted).toHaveBeenCalledExactlyOnceWith(3);
    });
  });
});
