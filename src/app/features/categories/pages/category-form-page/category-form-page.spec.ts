import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { CategoriesStore } from '@core/services/categories-store';
import { queryOne } from '../../../../../testing/dom';
import { CategoryFormPage } from './category-form-page';

describe('CategoryFormPage', () => {
  let fixture: ComponentFixture<CategoryFormPage>;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [{ provide: CategoriesStore, useValue: {} }] });
    fixture = TestBed.createComponent(CategoryFormPage);
    await fixture.whenStable();
  });

  it('muestra el panel de creación de categoría', () => {
    expect(queryOne(fixture, 'app-category-create-panel app-category-form form')).not.toBeNull();
  });
});
