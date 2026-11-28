import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { CategoriesStore } from '@core/services/categories-store';
import { CategoryForm } from '@features/categories/components/category-form/category-form';
import { queryOne, textOf } from '../../../../../testing/dom';
import { CategoryCreatePanel } from './category-create-panel';

describe('CategoryCreatePanel', () => {
  let fixture: ComponentFixture<CategoryCreatePanel>;
  let router: Router;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [{ provide: CategoriesStore, useValue: {} }] });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(CategoryCreatePanel);
    await fixture.whenStable();
  });

  it('muestra el título, el enlace para volver y el formulario', () => {
    expect(textOf(queryOne(fixture, 'h2'))).toBe('Nueva categoría');
    expect(queryOne(fixture, '.form-panel-back')?.getAttribute('href')).toBe('/categories');
    expect(queryOne(fixture, 'app-category-form form')).not.toBeNull();
  });

  it('al guardar vuelve a la lista de categorías', () => {
    fixture.debugElement.query(By.directive(CategoryForm)).componentInstance.saved.emit();

    expect(router.navigate).toHaveBeenCalledWith(['/categories']);
  });
});
