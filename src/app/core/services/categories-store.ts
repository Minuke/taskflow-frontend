import { httpResource } from '@angular/common/http';
import { computed, inject, Service } from '@angular/core';
import type { CategoryListItem } from '@core/models/category-list-item.model';
import type { CategoryPayload } from '@core/models/category-payload.model';
import { AuthStore } from '@core/services/auth-store';
import { CategoriesApi } from '@core/services/categories-api';
import { NotificationsStore } from '@core/services/notifications-store';
import { environment } from '@env/environment';

@Service()
export class CategoriesStore {
  private readonly authStore = inject(AuthStore);
  private readonly categoriesApi = inject(CategoriesApi);
  private readonly notifications = inject(NotificationsStore);

  // Lectura reactiva: solo se pide con sesión iniciada. El backend ya devuelve únicamente
  // las categorías del usuario autenticado.
  private readonly categoriesResource = httpResource<CategoryListItem[]>(() =>
    this.authStore.isAuthenticated() ? `${environment.apiUrl}/categories` : undefined,
  );

  readonly userCategories = computed(() =>
    this.categoriesResource.hasValue() ? this.categoriesResource.value() : [],
  );

  // Skeleton solo en la carga inicial: durante un reload se mantiene la lista visible.
  readonly isLoading = computed(() => this.categoriesResource.status() === 'loading');

  readonly error = computed(() =>
    this.categoriesResource.status() === 'error'
      ? 'No se han podido cargar las categorías. Inténtalo de nuevo.'
      : null,
  );

  reload(): void {
    this.categoriesResource.reload();
  }

  async create(payload: CategoryPayload): Promise<void> {
    await this.categoriesApi.create(payload);
    this.categoriesResource.reload();
    this.notifications.success('Categoría creada correctamente.');
  }

  async update(id: number, payload: CategoryPayload): Promise<void> {
    await this.categoriesApi.update(id, payload);
    this.categoriesResource.reload();
    this.notifications.success('Categoría actualizada correctamente.');
  }

  async delete(id: number): Promise<void> {
    await this.categoriesApi.delete(id);
    this.categoriesResource.reload();
    this.notifications.success('Categoría eliminada correctamente.');
  }
}
