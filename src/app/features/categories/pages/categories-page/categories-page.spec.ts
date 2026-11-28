import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { CategoriesStore } from '@core/services/categories-store';
import { queryOne, textOf } from '../../../../../testing/dom';
import { CategoriesPage } from './categories-page';

describe('CategoriesPage', () => {
  let fixture: ComponentFixture<CategoriesPage>;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: CategoriesStore,
          useValue: { isLoading: signal(false), error: signal(null), userCategories: signal([]) },
        },
      ],
    });
    fixture = TestBed.createComponent(CategoriesPage);
    await fixture.whenStable();
  });

  it('muestra el título y el enlace para crear una categoría', () => {
    expect(textOf(queryOne(fixture, 'h2'))).toBe('Categorías');
    const link = queryOne(fixture, '.page-header a');
    expect(textOf(link)).toBe('+ Crear categoría');
    expect(link?.getAttribute('href')).toBe('/categories/new');
  });

  it('incluye la lista de categorías', () => {
    expect(queryOne(fixture, 'app-category-list')).not.toBeNull();
  });
});
