import { TestBed } from '@angular/core/testing';
import { Priority } from '@core/models/priority.enum';
import type { TaskPayload } from '@core/models/task-payload.model';
import { buildTask } from '../../../testing/factories';
import { CategoriesStore } from './categories-store';
import { NotificationsStore } from './notifications-store';
import { TasksApi } from './tasks-api';
import { TasksStore } from './tasks-store';

describe('TasksStore', () => {
  const payload: TaskPayload = {
    title: 'Preparar informe',
    description: null,
    priority: Priority.High,
    estimatedHours: 2,
    dueDate: null,
    categoryId: 1,
  };
  const tasksApi = {
    create: vi.fn<TasksApi['create']>(),
    update: vi.fn<TasksApi['update']>(),
    complete: vi.fn<TasksApi['complete']>(),
    delete: vi.fn<TasksApi['delete']>(),
    uploadImage: vi.fn<TasksApi['uploadImage']>(),
    deleteImage: vi.fn<TasksApi['deleteImage']>(),
  };
  const categoriesStore = { reload: vi.fn<CategoriesStore['reload']>() };

  let store: TasksStore;
  let notifications: NotificationsStore;

  const messages = () => notifications.toasts().map((toast) => toast.message);

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [
        { provide: TasksApi, useValue: tasksApi },
        { provide: CategoriesStore, useValue: categoriesStore },
      ],
    });
    store = TestBed.inject(TasksStore);
    notifications = TestBed.inject(NotificationsStore);
  });

  describe('create', () => {
    it('guarda, recarga las categorías, avisa y devuelve la tarea', async () => {
      const created = buildTask({ id: 7 });
      tasksApi.create.mockResolvedValue(created);

      const result = await store.create(payload);

      expect(tasksApi.create).toHaveBeenCalledWith(payload);
      expect(categoriesStore.reload).toHaveBeenCalledOnce();
      expect(messages()).toEqual(['Tarea creada correctamente.']);
      expect(result).toBe(created);
    });

    it('si falla, propaga el error y no recarga ni avisa', async () => {
      const error = new Error('fallo');
      tasksApi.create.mockRejectedValue(error);

      await expect(store.create(payload)).rejects.toBe(error);

      expect(categoriesStore.reload).not.toHaveBeenCalled();
      expect(messages()).toEqual([]);
    });
  });

  describe('update', () => {
    it('guarda, recarga las categorías, avisa y devuelve la tarea', async () => {
      const updated = buildTask({ id: 7, title: 'Nuevo' });
      tasksApi.update.mockResolvedValue(updated);

      const result = await store.update(7, payload);

      expect(tasksApi.update).toHaveBeenCalledWith(7, payload);
      expect(categoriesStore.reload).toHaveBeenCalledOnce();
      expect(messages()).toEqual(['Tarea actualizada correctamente.']);
      expect(result).toBe(updated);
    });

    it('si falla, propaga el error y no recarga ni avisa', async () => {
      tasksApi.update.mockRejectedValue(new Error('fallo'));

      await expect(store.update(7, payload)).rejects.toThrow('fallo');

      expect(categoriesStore.reload).not.toHaveBeenCalled();
      expect(messages()).toEqual([]);
    });
  });

  describe('complete', () => {
    it('completa la tarea y avisa, sin recargar categorías', async () => {
      tasksApi.complete.mockResolvedValue(buildTask({ id: 7, completed: true }));

      await store.complete(7);

      expect(tasksApi.complete).toHaveBeenCalledWith(7);
      expect(categoriesStore.reload).not.toHaveBeenCalled();
      expect(messages()).toEqual(['Tarea completada.']);
    });

    it('si falla, propaga el error y no avisa', async () => {
      tasksApi.complete.mockRejectedValue(new Error('fallo'));

      await expect(store.complete(7)).rejects.toThrow('fallo');

      expect(messages()).toEqual([]);
    });
  });

  describe('delete', () => {
    it('borra, recarga las categorías y avisa', async () => {
      tasksApi.delete.mockResolvedValue();

      await store.delete(7);

      expect(tasksApi.delete).toHaveBeenCalledWith(7);
      expect(categoriesStore.reload).toHaveBeenCalledOnce();
      expect(messages()).toEqual(['Tarea eliminada correctamente.']);
    });

    it('si falla, propaga el error y no recarga ni avisa', async () => {
      tasksApi.delete.mockRejectedValue(new Error('fallo'));

      await expect(store.delete(7)).rejects.toThrow('fallo');

      expect(categoriesStore.reload).not.toHaveBeenCalled();
      expect(messages()).toEqual([]);
    });
  });

  describe('imagen', () => {
    it('uploadImage delega en la API y no muestra aviso propio', async () => {
      const file = new File(['x'], 'foto.png', { type: 'image/png' });
      const withImage = buildTask({ id: 7, image: '/media/tasks/7.png' });
      tasksApi.uploadImage.mockResolvedValue(withImage);

      const result = await store.uploadImage(7, file);

      expect(tasksApi.uploadImage).toHaveBeenCalledWith(7, file);
      expect(result).toBe(withImage);
      expect(messages()).toEqual([]);
    });

    it('removeImage delega en la API y no muestra aviso propio', async () => {
      const withoutImage = buildTask({ id: 7, image: null });
      tasksApi.deleteImage.mockResolvedValue(withoutImage);

      const result = await store.removeImage(7);

      expect(tasksApi.deleteImage).toHaveBeenCalledWith(7);
      expect(result).toBe(withoutImage);
      expect(messages()).toEqual([]);
    });
  });
});
