import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { CategoryListItem } from '@core/models/category-list-item.model';
import { CategoriesStore } from '@core/services/categories-store';
import { NotificationsStore } from '@core/services/notifications-store';
import { clickButton, queryAll, queryOne, textOf } from '../../../../../testing/dom';
import { buildCategoryListItem } from '../../../../../testing/factories';
import { CategoryList } from './category-list';

describe('CategoryList', () => {
  const isLoading = signal(false);
  const error = signal<string | null>(null);
  const userCategories = signal<CategoryListItem[]>([]);
  const categoriesStore = {
    isLoading,
    error,
    userCategories,
    reload: vi.fn<CategoriesStore['reload']>(),
    delete: vi.fn<CategoriesStore['delete']>(),
  };

  const work = buildCategoryListItem({ id: 1, name: 'Trabajo', taskCount: 3 });
  const home = buildCategoryListItem({ id: 2, name: 'Casa', taskCount: 0 });

  let fixture: ComponentFixture<CategoryList>;
  let notifications: NotificationsStore;

  async function render(): Promise<void> {
    fixture = TestBed.createComponent(CategoryList);
    await fixture.whenStable();
  }

  beforeEach(() => {
    vi.resetAllMocks();
    isLoading.set(false);
    error.set(null);
    userCategories.set([]);
    TestBed.configureTestingModule({
      providers: [{ provide: CategoriesStore, useValue: categoriesStore }],
    });
    notifications = TestBed.inject(NotificationsStore);
  });

  describe('estados', () => {
    it('mientras carga muestra el esqueleto y nada más', async () => {
      isLoading.set(true);

      await render();

      expect(queryAll(fixture, '.skeleton-row')).toHaveLength(3);
      expect(queryOne(fixture, '.category-list')).toBeNull();
    });

    it('si falla la carga muestra el error y permite reintentar', async () => {
      error.set('No se han podido cargar las categorías.');
      await render();

      expect(textOf(queryOne(fixture, '.error-state p'))).toBe(
        'No se han podido cargar las categorías.',
      );

      await clickButton(fixture, 'Reintentar');
      expect(categoriesStore.reload).toHaveBeenCalledOnce();
    });

    it('sin categorías muestra el mensaje de lista vacía', async () => {
      await render();

      expect(textOf(queryOne(fixture, '.empty-state'))).toContain('Todavía no tienes categorías');
    });
  });

  describe('con categorías', () => {
    beforeEach(async () => {
      userCategories.set([work, home]);
      await render();
    });

    it('muestra una fila por categoría con su nombre', () => {
      expect(queryAll(fixture, '.category-list-item h4').map(textOf)).toEqual(['Trabajo', 'Casa']);
    });

    it('muestra cuántas tareas tiene cada una', () => {
      expect(queryAll(fixture, '.category-task-count').map(textOf)).toEqual([
        '3 tareas',
        '0 tareas',
      ]);
    });

    it('enlaza al detalle y a la edición de cada categoría', () => {
      const detail = queryAll<HTMLAnchorElement>(fixture, '.stretched-link');
      const edit = queryAll<HTMLAnchorElement>(fixture, 'a.btn');

      expect(detail.map((link) => link.getAttribute('href'))).toEqual([
        '/categories/1',
        '/categories/2',
      ]);
      expect(detail.map((link) => link.getAttribute('aria-label'))).toEqual([
        'Ver Trabajo',
        'Ver Casa',
      ]);
      expect(edit.map((link) => link.getAttribute('href'))).toEqual([
        '/categories/1/edit',
        '/categories/2/edit',
      ]);
    });

    it('no pide confirmación hasta que se pulsa Eliminar', () => {
      expect(queryOne(fixture, 'app-confirm-dialog')).toBeNull();
    });

    describe('eliminar', () => {
      const clickDelete = async (index: number) => {
        queryAll<HTMLButtonElement>(fixture, '.btn-danger')[index].click();
        await fixture.whenStable();
      };

      it('pide confirmación mencionando la categoría', async () => {
        await clickDelete(0);

        expect(textOf(queryOne(fixture, 'app-confirm-dialog h3'))).toBe('Eliminar categoría');
        expect(textOf(queryOne(fixture, 'app-confirm-dialog strong'))).toBe('Trabajo');
        expect(categoriesStore.delete).not.toHaveBeenCalled();
      });

      it('al cancelar cierra el diálogo y no borra nada', async () => {
        await clickDelete(0);

        await clickButton(fixture, 'Cancelar');

        expect(queryOne(fixture, 'app-confirm-dialog')).toBeNull();
        expect(categoriesStore.delete).not.toHaveBeenCalled();
      });

      it('al confirmar borra la categoría elegida y cierra el diálogo', async () => {
        categoriesStore.delete.mockResolvedValue();
        await clickDelete(1);

        await clickButton(fixture, 'Confirmar');

        expect(categoriesStore.delete).toHaveBeenCalledWith(2);
        expect(queryOne(fixture, 'app-confirm-dialog')).toBeNull();
        expect(notifications.toasts()).toEqual([]);
      });

      it('si falla muestra el mensaje del servidor en un aviso de error', async () => {
        categoriesStore.delete.mockRejectedValue(
          new HttpErrorResponse({ status: 404, error: { detail: 'Categoría no encontrada.' } }),
        );
        await clickDelete(0);

        await clickButton(fixture, 'Confirmar');

        expect(notifications.toasts().map((toast) => [toast.type, toast.message])).toEqual([
          ['error', 'Categoría no encontrada.'],
        ]);
      });

      it('si falla sin detalle usa el texto por defecto', async () => {
        categoriesStore.delete.mockRejectedValue(new Error('raro'));
        await clickDelete(0);

        await clickButton(fixture, 'Confirmar');

        expect(notifications.toasts().map((toast) => toast.message)).toEqual([
          'No se ha podido eliminar la categoría. Inténtalo de nuevo más tarde.',
        ]);
      });
    });
  });
});
