import { Location } from '@angular/common';
import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { CategoriesStore } from '@core/services/categories-store';
import { TasksStore } from '@core/services/tasks-store';
import { clickButton, queryOne, textOf } from '../../../../../testing/dom';
import { TaskForm } from '../task-form/task-form';
import { TaskCreatePanel } from './task-create-panel';

describe('TaskCreatePanel', () => {
  const location = { back: vi.fn() };

  let fixture: ComponentFixture<TaskCreatePanel>;
  let router: Router;

  async function render(presetCategoryId?: string): Promise<void> {
    fixture = TestBed.createComponent(TaskCreatePanel);
    if (presetCategoryId !== undefined) {
      fixture.componentRef.setInput('presetCategoryId', presetCategoryId);
    }
    await fixture.whenStable();
  }

  const emitSaved = () =>
    fixture.debugElement.query(By.directive(TaskForm)).componentInstance.saved.emit();

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [
        { provide: Location, useValue: location },
        { provide: TasksStore, useValue: {} },
        { provide: CategoriesStore, useValue: { userCategories: signal([]) } },
      ],
    });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  it('muestra el título y el formulario de tarea', async () => {
    await render();

    expect(textOf(queryOne(fixture, 'h2'))).toBe('Nueva tarea');
    expect(queryOne(fixture, 'app-task-form form')).not.toBeNull();
  });

  it('pasa la categoría preseleccionada al formulario', async () => {
    await render('5');

    const form = fixture.debugElement.query(By.directive(TaskForm)).componentInstance;
    expect(form.presetCategoryId()).toBe('5');
  });

  it('"Volver atrás" vuelve a la página anterior', async () => {
    await render();

    await clickButton(fixture, '← Volver atrás');

    expect(location.back).toHaveBeenCalledOnce();
  });

  it('al guardar sin categoría preseleccionada vuelve a la lista de tareas', async () => {
    await render();

    emitSaved();

    expect(router.navigate).toHaveBeenCalledWith(['/tasks']);
  });

  it('al guardar con categoría preseleccionada vuelve al detalle de esa categoría', async () => {
    await render('5');

    emitSaved();

    expect(router.navigate).toHaveBeenCalledWith(['/categories', '5']);
  });
});
