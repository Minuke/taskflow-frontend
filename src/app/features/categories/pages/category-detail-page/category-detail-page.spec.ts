import { Location, registerLocaleData } from '@angular/common';
import { HttpTestingController } from '@angular/common/http/testing';
import localeEs from '@angular/common/locales/es';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { TaskPage } from '@core/models/task-page.model';
import { environment } from '@env/environment';
import {
  clickButton,
  findButton,
  queryAll,
  queryOne,
  settle,
  textOf,
} from '../../../../../testing/dom';
import { buildCategory, buildTask } from '../../../../../testing/factories';
import { CategoryDetailPage } from './category-detail-page';

function taskPage(items = [buildTask()], total = items.length): TaskPage {
  return { items, total, page: 1, pageSize: 100, totalPages: 1 };
}

describe('CategoryDetailPage', () => {
  const categoryUrl = `${environment.apiUrl}/categories/5`;
  const tasksUrl = `${environment.apiUrl}/tasks`;
  const location = { back: vi.fn() };
  const category = buildCategory({
    id: 5,
    name: 'Estudios',
    description: 'Cursos y lecturas',
    createdAt: '2026-03-15T12:00:00Z',
    updatedAt: '2026-04-20T12:00:00Z',
  });

  let fixture: ComponentFixture<CategoryDetailPage>;
  let httpMock: HttpTestingController;

  // Atiende las dos peticiones que lanza la página: la categoría y sus tareas.
  async function respond(categoryBody: object, tasks: TaskPage = taskPage([], 0)): Promise<void> {
    httpMock.expectOne(categoryUrl).flush(categoryBody);
    httpMock.expectOne((req) => req.url === tasksUrl).flush(tasks);
    await settle(fixture);
  }

  beforeAll(() => {
    registerLocaleData(localeEs);
  });

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({ providers: [{ provide: Location, useValue: location }] });
    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(CategoryDetailPage);
    fixture.componentRef.setInput('id', '5');
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  describe('peticiones', () => {
    it('pide la categoría y sus tareas filtradas en el servidor', () => {
      const tasksReq = httpMock.expectOne((req) => req.url === tasksUrl);

      expect(tasksReq.request.params.get('category_id')).toBe('5');
      expect(tasksReq.request.params.get('page_size')).toBe('100');
      httpMock.expectOne(categoryUrl);
    });

    it('mientras carga muestra el esqueleto', () => {
      httpMock.expectOne(categoryUrl);
      httpMock.expectOne((req) => req.url === tasksUrl);

      expect(queryAll(fixture, '.skeleton-row')).toHaveLength(3);
    });
  });

  describe('categoría cargada', () => {
    it('muestra el nombre, la descripción y el total de tareas', async () => {
      await respond(category, taskPage([buildTask({ id: 1 }), buildTask({ id: 2 })], 12));

      expect(textOf(queryOne(fixture, 'h2'))).toBe('Estudios');
      expect(queryAll(fixture, '.detail-page > p').map(textOf)).toContain('Cursos y lecturas');
      expect(textOf(queryOne(fixture, '.detail-meta'))).toBe('12 tareas asociadas');
    });

    it('no muestra párrafo de descripción si la categoría no tiene', async () => {
      await respond({ ...category, description: null });

      expect(queryOne(fixture, '.detail-page > h2 + p')?.classList).toContain('detail-meta');
    });

    it('muestra las fechas de creación y modificación en español', async () => {
      await respond(category);

      expect(textOf(queryOne(fixture, '.detail-dates'))).toBe(
        'Creada: 15 Marzo 2026 · Modificada: 20 Abril 2026',
      );
    });

    it('enlaza a crear una tarea con la categoría ya elegida', async () => {
      await respond(category);

      const link = queryOne<HTMLAnchorElement>(fixture, '.detail-section-header a');
      const href = new URL(link?.getAttribute('href') ?? '', 'http://x');
      expect(href.pathname).toBe('/tasks/new');
      expect(href.searchParams.get('categoryId')).toBe('5');
    });

    it('el enlace "Volver atrás" vuelve a la página anterior', async () => {
      await respond(category);

      await clickButton(fixture, '← Volver atrás');

      expect(location.back).toHaveBeenCalledOnce();
    });
  });

  describe('tareas asociadas', () => {
    it('muestra una etiqueta por tarea con enlace a su detalle y retorno a la categoría', async () => {
      await respond(
        category,
        taskPage([
          buildTask({ id: 1, title: 'Leer capítulo' }),
          buildTask({ id: 2, title: 'Practicar SQL' }),
        ]),
      );

      const chips = queryAll<HTMLAnchorElement>(fixture, '.task-chip');
      expect(chips.map(textOf)).toEqual(['Leer capítulo', 'Practicar SQL']);
      const href = new URL(chips[0].getAttribute('href') ?? '', 'http://x');
      expect(href.pathname).toBe('/tasks/1');
      expect(href.searchParams.get('returnTo')).toBe('/categories/5');
    });

    it('marca como completadas las tareas completadas', async () => {
      await respond(
        category,
        taskPage([buildTask({ id: 1, completed: true }), buildTask({ id: 2, completed: false })]),
      );

      const chips = queryAll(fixture, '.task-chip');
      expect(chips.map((chip) => chip.classList.contains('task-chip-completed'))).toEqual([
        true,
        false,
      ]);
    });

    it('si no hay tareas lo indica', async () => {
      await respond(category, taskPage([], 0));

      expect(queryAll(fixture, '.task-chip')).toHaveLength(0);
      expect(textOf(queryOne(fixture, '.empty-state'))).toBe(
        'Esta categoría todavía no tiene tareas asociadas.',
      );
    });
  });

  describe('errores de carga', () => {
    it('un 404 indica que la categoría no existe', async () => {
      httpMock
        .expectOne(categoryUrl)
        .flush({ detail: 'x' }, { status: 404, statusText: 'Not Found' });
      httpMock.expectOne((req) => req.url === tasksUrl).flush(taskPage([], 0));
      await settle(fixture);

      expect(textOf(queryOne(fixture, '.empty-state'))).toBe(
        'Esta categoría no existe o no tienes acceso a ella.',
      );
    });

    it('otro error muestra un mensaje y permite reintentar', async () => {
      httpMock.expectOne(categoryUrl).flush({ detail: 'x' }, { status: 500, statusText: 'Error' });
      httpMock.expectOne((req) => req.url === tasksUrl).flush(taskPage([], 0));
      await settle(fixture);

      expect(textOf(queryOne(fixture, '.error-state p'))).toBe(
        'No se ha podido cargar la categoría. Inténtalo de nuevo.',
      );

      findButton(fixture, 'Reintentar')?.click();
      fixture.detectChanges();
      httpMock.expectOne(categoryUrl).flush(category);
      await settle(fixture);

      expect(textOf(queryOne(fixture, 'h2'))).toBe('Estudios');
    });
  });
});
