import { Location } from '@angular/common';
import { HttpTestingController } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { CategoriesStore } from '@core/services/categories-store';
import { environment } from '@env/environment';
import { CategoryForm } from '@features/categories/components/category-form/category-form';
import {
  clickButton,
  findButton,
  queryAll,
  queryOne,
  settle,
  textOf,
} from '../../../../../testing/dom';
import { buildCategory } from '../../../../../testing/factories';
import { CategoryEditPage } from './category-edit-page';

describe('CategoryEditPage', () => {
  const url = `${environment.apiUrl}/categories/5`;
  const location = { back: vi.fn() };

  let fixture: ComponentFixture<CategoryEditPage>;
  let httpMock: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [
        { provide: Location, useValue: location },
        { provide: CategoriesStore, useValue: {} },
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(CategoryEditPage);
    fixture.componentRef.setInput('id', '5');
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('pide la categoría indicada en la ruta y mientras tanto muestra el esqueleto', () => {
    const req = httpMock.expectOne(url);

    expect(req.request.method).toBe('GET');
    expect(queryAll(fixture, '.skeleton-row')).toHaveLength(3);
    expect(queryOne(fixture, 'app-category-form')).toBeNull();
  });

  describe('categoría cargada', () => {
    const category = buildCategory({ id: 5, name: 'Estudios', description: 'Cursos' });

    beforeEach(async () => {
      httpMock.expectOne(url).flush(category);
      await settle(fixture);
    });

    it('muestra el formulario rellenado con la categoría', () => {
      expect(textOf(queryOne(fixture, 'h2'))).toBe('Editar categoría');
      expect(queryOne<HTMLInputElement>(fixture, '#category-name')?.value).toBe('Estudios');
      expect(queryOne<HTMLTextAreaElement>(fixture, '#category-description')?.value).toBe('Cursos');
    });

    it('al guardar vuelve a la lista de categorías', () => {
      fixture.debugElement.query(By.directive(CategoryForm)).componentInstance.saved.emit();

      expect(router.navigate).toHaveBeenCalledWith(['/categories']);
    });

    it('al cancelar vuelve a la página anterior', () => {
      fixture.debugElement.query(By.directive(CategoryForm)).componentInstance.cancelled.emit();

      expect(location.back).toHaveBeenCalledOnce();
    });

    it('el enlace "Volver atrás" vuelve a la página anterior', async () => {
      await clickButton(fixture, '← Volver atrás');

      expect(location.back).toHaveBeenCalledOnce();
    });
  });

  describe('errores de carga', () => {
    it('un 404 indica que la categoría no existe', async () => {
      httpMock
        .expectOne(url)
        .flush({ detail: 'No existe.' }, { status: 404, statusText: 'Not Found' });
      await settle(fixture);

      expect(textOf(queryOne(fixture, '.empty-state'))).toBe(
        'Esta categoría no existe o no tienes acceso a ella.',
      );
      expect(queryOne(fixture, 'app-category-form')).toBeNull();
    });

    it('otro error muestra un mensaje y permite reintentar', async () => {
      httpMock.expectOne(url).flush({ detail: 'x' }, { status: 500, statusText: 'Error' });
      await settle(fixture);

      expect(textOf(queryOne(fixture, '.error-state p'))).toBe(
        'No se ha podido cargar la categoría. Inténtalo de nuevo.',
      );

      findButton(fixture, 'Reintentar')?.click();
      fixture.detectChanges();
      const retry = httpMock.expectOne(url);
      retry.flush(buildCategory({ id: 5, name: 'Estudios' }));
      await settle(fixture);

      expect(queryOne(fixture, 'app-category-form')).not.toBeNull();
    });
  });
});
