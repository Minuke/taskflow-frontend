import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { CategoriesStore } from '@core/services/categories-store';
import { TasksStore } from '@core/services/tasks-store';
import { TaskCreatePanel } from '@features/tasks/components/task-create-panel/task-create-panel';
import { queryOne } from '../../../../../testing/dom';
import { TaskFormPage } from './task-form-page';

describe('TaskFormPage', () => {
  let fixture: ComponentFixture<TaskFormPage>;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: TasksStore, useValue: {} },
        { provide: CategoriesStore, useValue: { userCategories: signal([]) } },
      ],
    });
    fixture = TestBed.createComponent(TaskFormPage);
    await fixture.whenStable();
  });

  const panel = () => fixture.debugElement.query(By.directive(TaskCreatePanel)).componentInstance;

  it('muestra el panel de creación de tarea', () => {
    expect(queryOne(fixture, 'app-task-create-panel app-task-form form')).not.toBeNull();
  });

  it('sin categoryId en la ruta no preselecciona categoría', () => {
    expect(panel().presetCategoryId()).toBeNull();
  });

  it('pasa el categoryId de la ruta como categoría preseleccionada', async () => {
    fixture.componentRef.setInput('categoryId', '8');
    await fixture.whenStable();

    expect(panel().presetCategoryId()).toBe('8');
  });
});
