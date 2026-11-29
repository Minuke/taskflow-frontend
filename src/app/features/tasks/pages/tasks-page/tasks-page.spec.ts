import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { AuthStore } from '@core/services/auth-store';
import { queryOne, textOf } from '../../../../../testing/dom';
import { TasksPage } from './tasks-page';

describe('TasksPage', () => {
  let fixture: ComponentFixture<TasksPage>;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [{ provide: AuthStore, useValue: { user: () => null } }],
    });
    fixture = TestBed.createComponent(TasksPage);
    await fixture.whenStable();
  });

  it('muestra el título "Tareas"', () => {
    expect(textOf(queryOne(fixture, 'h2'))).toBe('Tareas');
  });

  it('ofrece un enlace para crear una tarea', () => {
    const link = queryOne<HTMLAnchorElement>(fixture, '.page-header a');

    expect(textOf(link)).toBe('+ Crear tarea');
    expect(link?.getAttribute('href')).toBe('/tasks/new');
  });

  it('incluye la lista de tareas', () => {
    expect(queryOne(fixture, 'app-task-list')).not.toBeNull();
  });
});
