import { inject, Service } from '@angular/core';
import type { Task } from '@core/models/task.model';
import type { TaskPayload } from '@core/models/task-payload.model';
import { CategoriesStore } from '@core/services/categories-store';
import { TasksApi } from '@core/services/tasks-api';

// Coordina las escrituras de tareas. Las lecturas viven en cada pantalla (httpResource).
@Service()
export class TasksStore {
  private readonly categoriesStore = inject(CategoriesStore);
  private readonly tasksApi = inject(TasksApi);

  async create(payload: TaskPayload): Promise<Task> {
    const task = await this.tasksApi.create(payload);
    this.categoriesStore.reload();
    return task;
  }

  async update(id: number, payload: TaskPayload): Promise<Task> {
    const task = await this.tasksApi.update(id, payload);
    this.categoriesStore.reload();
    return task;
  }

  async complete(id: number): Promise<void> {
    await this.tasksApi.complete(id);
  }

  async delete(id: number): Promise<void> {
    await this.tasksApi.delete(id);
    this.categoriesStore.reload();
  }

  uploadImage(id: number, file: File): Promise<Task> {
    return this.tasksApi.uploadImage(id, file);
  }

  removeImage(id: number): Promise<Task> {
    return this.tasksApi.deleteImage(id);
  }
}
