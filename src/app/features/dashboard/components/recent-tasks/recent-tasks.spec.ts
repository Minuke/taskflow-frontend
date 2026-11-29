import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Priority } from '@core/models/priority.enum';
import type { Task } from '@core/models/task.model';
import { queryAll, queryOne, textOf } from '../../../../../testing/dom';
import { buildCategory, buildTask } from '../../../../../testing/factories';
import { RecentTasks } from './recent-tasks';

describe('RecentTasks', () => {
  let fixture: ComponentFixture<RecentTasks>;

  async function render(tasks: Task[]): Promise<void> {
    fixture = TestBed.createComponent(RecentTasks);
    fixture.componentRef.setInput('tasks', tasks);
    fixture.componentRef.setInput('categories', [buildCategory({ id: 3, name: 'Estudios' })]);
    await fixture.whenStable();
  }

  const link = () => queryOne<HTMLAnchorElement>(fixture, '.task-mini-card');

  beforeAll(() => {
    registerLocaleData(localeEs);
  });

  it('muestra el título de la sección', async () => {
    await render([]);

    expect(textOf(queryOne(fixture, 'h3'))).toBe('Tareas recientes');
  });

  it('sin tareas no muestra ninguna tarjeta', async () => {
    await render([]);

    expect(queryAll(fixture, '.task-mini-card')).toHaveLength(0);
  });

  it('muestra una tarjeta por tarea con su título', async () => {
    await render([buildTask({ id: 1, title: 'Leer' }), buildTask({ id: 2, title: 'Escribir' })]);

    expect(queryAll(fixture, '.dashboard-task-title').map(textOf)).toEqual(['Leer', 'Escribir']);
  });

  it('enlaza al detalle de la tarea indicando que se vuelve al dashboard', async () => {
    await render([buildTask({ id: 7 })]);

    const href = new URL(link()?.getAttribute('href') ?? '', 'http://x');
    expect(href.pathname).toBe('/tasks/7');
    expect(href.searchParams.get('returnTo')).toBe('/dashboard');
  });

  it('muestra categoría y prioridad de la tarea', async () => {
    await render([buildTask({ categoryId: 3, priority: Priority.Low, dueDate: '2026-05-20' })]);

    expect(textOf(queryOne(fixture, '.dashboard-task-meta'))).toBe('Estudios · Baja · Pendiente');
  });

  it('una tarea sin categoría muestra "Sin categoría"', async () => {
    await render([buildTask({ categoryId: null, dueDate: '2026-05-20' })]);

    expect(textOf(queryOne(fixture, '.dashboard-task-meta'))).toContain('Sin categoría');
  });

  it('una tarea completada muestra "Completada" y se marca como tal', async () => {
    await render([buildTask({ completed: true })]);

    expect(link()?.classList).toContain('task-mini-card-completed');
    expect(textOf(queryOne(fixture, '.dashboard-task-meta'))).toContain('Completada');
  });

  it('una tarea pendiente no se marca como completada', async () => {
    await render([buildTask({ completed: false })]);

    expect(link()?.classList).not.toContain('task-mini-card-completed');
  });
});
