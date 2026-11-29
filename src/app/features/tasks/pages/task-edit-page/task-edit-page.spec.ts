import { Location } from '@angular/common';
import { HttpTestingController } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { CategoriesStore } from '@core/services/categories-store';
import { TasksStore } from '@core/services/tasks-store';
import { environment } from '@env/environment';
import { TaskForm } from '@features/tasks/components/task-form/task-form';
import {
  clickButton,
  findButton,
  queryAll,
  queryOne,
  settle,
  textOf,
} from '../../../../../testing/dom';
import { buildTask } from '../../../../../testing/factories';
import { TaskEditPage } from './task-edit-page';

describe('TaskEditPage', () => {
  const url = `${environment.apiUrl}/tasks/5`;
  const location = { back: vi.fn() };

  let fixture: ComponentFixture<TaskEditPage>;
  let httpMock: HttpTestingController;
  let router: Router;

  const taskForm = () => fixture.debugElement.query(By.directive(TaskForm)).componentInstance;

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [
        { provide: Location, useValue: location },
        { provide: TasksStore, useValue: {} },
        { provide: CategoriesStore, useValue: { userCategories: signal([]) } },
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(TaskEditPage);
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
    expect(queryOne(fixture, 'app-task-form')).toBeNull();
  });

  describe('tarea cargada', () => {
    const task = buildTask({ id: 5, title: 'Preparar informe' });

    beforeEach(async () => {
      httpMock.expectOne(url).flush(task);
      await settle(fixture);
    });

    it('muestra el formulario de edición con la tarea', () => {
      expect(textOf(queryOne(fixture, 'h2'))).toBe('Editar tarea');
      expect(queryOne<HTMLInputElement>(fixture, '#task-title')?.value).toBe('Preparar informe');
    });

    it('al guardar vuelve a la ruta indicada en returnTo', async () => {
      fixture.componentRef.setInput('returnTo', '/categories/3');
      await settle(fixture);

      taskForm().saved.emit();

      expect(router.navigateByUrl).toHaveBeenCalledWith('/categories/3');
    });

    it('al guardar sin returnTo vuelve a la lista de tareas', () => {
      taskForm().saved.emit();

      expect(router.navigateByUrl).toHaveBeenCalledWith('/tasks');
    });

    it('al cancelar vuelve a la página anterior', () => {
      taskForm().cancelled.emit();

      expect(location.back).toHaveBeenCalledOnce();
    });

    it('"Volver atrás" vuelve a la página anterior', async () => {
      await clickButton(fixture, '← Volver atrás');

      expect(location.back).toHaveBeenCalledOnce();
    });
  });

  describe('errores de carga', () => {
    it('un 404 indica que la tarea no existe', async () => {
      httpMock.expectOne(url).flush({ detail: 'x' }, { status: 404, statusText: 'Not Found' });
      await settle(fixture);

      expect(textOf(queryOne(fixture, '.empty-state'))).toBe(
        'Esta tarea no existe o no tienes acceso a ella.',
      );
      expect(queryOne(fixture, 'app-task-form')).toBeNull();
    });

    it('otro error muestra un mensaje y permite reintentar', async () => {
      httpMock.expectOne(url).flush({ detail: 'x' }, { status: 500, statusText: 'Error' });
      await settle(fixture);

      expect(textOf(queryOne(fixture, '.error-state p'))).toBe(
        'No se ha podido cargar la tarea. Inténtalo de nuevo.',
      );

      findButton(fixture, 'Reintentar')?.click();
      fixture.detectChanges();
      httpMock.expectOne(url).flush(buildTask({ id: 5 }));
      await settle(fixture);

      expect(queryOne(fixture, 'app-task-form')).not.toBeNull();
    });
  });
});
