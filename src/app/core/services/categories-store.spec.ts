import { HttpTestingController } from '@angular/common/http/testing';
import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { CategoryPayload } from '@core/models/category-payload.model';
import { environment } from '@env/environment';
import { buildCategory, buildCategoryListItem } from '../../../testing/factories';
import { AuthStore } from './auth-store';
import { CategoriesApi } from './categories-api';
import { CategoriesStore } from './categories-store';
import { NotificationsStore } from './notifications-store';

describe('CategoriesStore', () => {
  const url = `${environment.apiUrl}/categories`;
  const payload: CategoryPayload = { name: 'Casa', description: null };
  const isAuthenticated = signal(false);
  const categoriesApi = {
    create: vi.fn<CategoriesApi['create']>(),
    update: vi.fn<CategoriesApi['update']>(),
    delete: vi.fn<CategoriesApi['delete']>(),
  };

  let store: CategoriesStore;
  let httpMock: HttpTestingController;
  let notifications: NotificationsStore;

  async function settle(): Promise<void> {
    TestBed.tick();
    await TestBed.inject(ApplicationRef).whenStable();
  }

  // Inicia sesión y atiende la primera lectura de /categories con la lista indicada.
  async function loadCategories(items = [buildCategoryListItem({ id: 1, name: 'Trabajo' })]) {
    isAuthenticated.set(true);
    TestBed.tick();
    httpMock.expectOne(url).flush(items);
    await settle();
  }

  beforeEach(() => {
    vi.resetAllMocks();
    isAuthenticated.set(false);
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthStore, useValue: { isAuthenticated } },
        { provide: CategoriesApi, useValue: categoriesApi },
      ],
    });
    store = TestBed.inject(CategoriesStore);
    httpMock = TestBed.inject(HttpTestingController);
    notifications = TestBed.inject(NotificationsStore);
  });

  afterEach(() => {
    httpMock.verify();
  });

  describe('lectura', () => {
    it('sin sesión no pide nada y la lista está vacía', () => {
      TestBed.tick();

      httpMock.expectNone(url);
      expect(store.userCategories()).toEqual([]);
      expect(store.error()).toBeNull();
    });

    it('con sesión pide las categorías y las expone', async () => {
      const items = [
        buildCategoryListItem({ id: 1, name: 'Trabajo', taskCount: 3 }),
        buildCategoryListItem({ id: 2, name: 'Casa', taskCount: 0 }),
      ];

      await loadCategories(items);

      expect(store.userCategories()).toEqual(items);
      expect(store.isLoading()).toBe(false);
      expect(store.error()).toBeNull();
    });

    it('indica que está cargando mientras espera la primera respuesta', () => {
      isAuthenticated.set(true);
      TestBed.tick();

      expect(store.isLoading()).toBe(true);

      httpMock.expectOne(url).flush([]);
    });

    it('expone un mensaje de error si la carga falla', async () => {
      isAuthenticated.set(true);
      TestBed.tick();
      httpMock.expectOne(url).flush({ detail: 'Error' }, { status: 500, statusText: 'Error' });
      await settle();

      expect(store.error()).toBe('No se han podido cargar las categorías. Inténtalo de nuevo.');
      expect(store.userCategories()).toEqual([]);
    });

    it('reload vuelve a pedir la lista sin mostrar el estado de carga inicial', async () => {
      const first = [buildCategoryListItem({ id: 1, name: 'Trabajo' })];
      await loadCategories(first);

      store.reload();
      TestBed.tick();

      // Durante la recarga se mantiene la lista visible y no vuelve el "skeleton".
      expect(store.isLoading()).toBe(false);
      expect(store.userCategories()).toEqual(first);

      const second = [buildCategoryListItem({ id: 2, name: 'Casa' })];
      httpMock.expectOne(url).flush(second);
      await settle();

      expect(store.userCategories()).toEqual(second);
    });

    it('al cerrar sesión la lista se vacía', async () => {
      await loadCategories();

      isAuthenticated.set(false);
      await settle();

      expect(store.userCategories()).toEqual([]);
    });
  });

  describe('escrituras', () => {
    beforeEach(async () => {
      await loadCategories();
    });

    it('create guarda, recarga la lista y avisa del éxito', async () => {
      categoriesApi.create.mockResolvedValue(buildCategory({ id: 9, name: 'Casa' }));

      await store.create(payload);
      TestBed.tick();

      expect(categoriesApi.create).toHaveBeenCalledWith(payload);
      httpMock.expectOne(url).flush([]);
      expect(notifications.toasts().map((toast) => toast.message)).toEqual([
        'Categoría creada correctamente.',
      ]);
    });

    it('update guarda, recarga la lista y avisa del éxito', async () => {
      categoriesApi.update.mockResolvedValue(buildCategory({ id: 1, name: 'Casa' }));

      await store.update(1, payload);
      TestBed.tick();

      expect(categoriesApi.update).toHaveBeenCalledWith(1, payload);
      httpMock.expectOne(url).flush([]);
      expect(notifications.toasts().map((toast) => toast.message)).toEqual([
        'Categoría actualizada correctamente.',
      ]);
    });

    it('delete borra, recarga la lista y avisa del éxito', async () => {
      categoriesApi.delete.mockResolvedValue();

      await store.delete(1);
      TestBed.tick();

      expect(categoriesApi.delete).toHaveBeenCalledWith(1);
      httpMock.expectOne(url).flush([]);
      expect(notifications.toasts().map((toast) => toast.message)).toEqual([
        'Categoría eliminada correctamente.',
      ]);
    });

    it.each([
      ['create', (s: CategoriesStore) => s.create(payload), 'create' as const],
      ['update', (s: CategoriesStore) => s.update(1, payload), 'update' as const],
      ['delete', (s: CategoriesStore) => s.delete(1), 'delete' as const],
    ])('%s: si falla, propaga el error y no recarga ni avisa', async (_name, action, method) => {
      const error = new Error('fallo');
      categoriesApi[method].mockRejectedValue(error);

      await expect(action(store)).rejects.toBe(error);
      TestBed.tick();

      httpMock.expectNone(url);
      expect(notifications.toasts()).toEqual([]);
    });
  });
});
