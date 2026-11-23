import { httpResource } from '@angular/common/http';
import { computed, inject, Service } from '@angular/core';
import type { Task } from '@core/models/task.model';
import type { TaskPage } from '@core/models/task-page.model';
import type { TaskPayload } from '@core/models/task-payload.model';
import { AuthStore } from '@core/services/auth-store';
import { CategoriesStore } from '@core/services/categories-store';
import { TasksApi } from '@core/services/tasks-api';
import { environment } from '@env/environment';

// TEMPORAL (hasta C5/C6): el listado, el dashboard y el detalle de categoría siguen
// filtrando en memoria, así que se carga la primera página con el máximo que admite el backend.
const BRIDGE_PAGE_SIZE = 100;

@Service()
export class TasksStore {
  private readonly authStore = inject(AuthStore);
  private readonly categoriesStore = inject(CategoriesStore);
  private readonly tasksApi = inject(TasksApi);

  // Lectura reactiva: solo se pide con sesión iniciada. El backend ya filtra por usuario.
  private readonly tasksResource = httpResource<TaskPage>(() =>
    this.authStore.isAuthenticated()
      ? { url: `${environment.apiUrl}/tasks`, params: { page_size: BRIDGE_PAGE_SIZE } }
      : undefined,
  );

  readonly userTasks = computed(() =>
    this.tasksResource.hasValue() ? this.tasksResource.value().items : [],
  );

  // Skeleton solo en la carga inicial: durante un reload se mantiene la lista visible.
  readonly isLoading = computed(() => this.tasksResource.status() === 'loading');

  readonly error = computed(() =>
    this.tasksResource.status() === 'error'
      ? 'No se han podido cargar las tareas. Inténtalo de nuevo.'
      : null,
  );

  reload(): void {
    this.tasksResource.reload();
  }

  async create(payload: TaskPayload): Promise<Task> {
    const task = await this.tasksApi.create(payload);
    this.reloadAfterChange();
    return task;
  }

  async update(id: number, payload: TaskPayload): Promise<Task> {
    const task = await this.tasksApi.update(id, payload);
    this.reloadAfterChange();
    return task;
  }

  async complete(id: number): Promise<void> {
    await this.tasksApi.complete(id);
    this.tasksResource.reload();
  }

  async delete(id: number): Promise<void> {
    await this.tasksApi.delete(id);
    this.reloadAfterChange();
  }

  async uploadImage(id: number, file: File): Promise<Task> {
    const task = await this.tasksApi.uploadImage(id, file);
    this.tasksResource.reload();
    return task;
  }

  async removeImage(id: number): Promise<Task> {
    const task = await this.tasksApi.deleteImage(id);
    this.tasksResource.reload();
    return task;
  }

  // Crear, editar (la categoría puede cambiar) y borrar alteran el taskCount de las categorías.
  private reloadAfterChange(): void {
    this.tasksResource.reload();
    this.categoriesStore.reload();
  }
}
