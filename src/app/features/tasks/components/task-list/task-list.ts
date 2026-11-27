import { httpResource } from '@angular/common/http';
import {
  Component,
  computed,
  debounced,
  effect,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { DueFilter } from '@core/models/due-filter.enum';
import type { Task } from '@core/models/task.model';
import type { TaskPage } from '@core/models/task-page.model';
import { TaskStatus } from '@core/models/task-status.enum';
import { CategoriesStore } from '@core/services/categories-store';
import { NotificationsStore } from '@core/services/notifications-store';
import { TaskFiltersStore } from '@core/services/task-filters-store';
import { TasksStore } from '@core/services/tasks-store';
import { describeHttpError } from '@core/utils/http-error.util';
import { createHttpParams } from '@core/utils/http-params.util';
import { environment } from '@env/environment';
import { TaskFiltersPanel } from '@features/tasks/components/task-filters-panel/task-filters-panel';
import { TaskResultsList } from '@features/tasks/components/task-results-list/task-results-list';
import { ConfirmDialog } from '@shared/components/confirm-dialog/confirm-dialog';
import { SkeletonList } from '@shared/components/skeleton-list/skeleton-list';

const PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 300;

@Component({
  selector: 'app-task-list',
  imports: [ConfirmDialog, SkeletonList, TaskFiltersPanel, TaskResultsList],
  templateUrl: './task-list.html',
  styleUrl: './task-list.scss',
})
export class TaskList {
  private readonly tasksStore = inject(TasksStore);
  protected readonly categoriesStore = inject(CategoriesStore);
  protected readonly filtersStore = inject(TaskFiltersStore);
  private readonly notifications = inject(NotificationsStore);

  protected readonly pageSize = PAGE_SIZE;
  protected readonly deletingTask = signal<Task | null>(null);

  // EXPERIMENTAL (Angular 22). Si cambia o prefieres no usarlo, sustitúyelo por
  // this.filtersStore.searchTerm() en filterParams (la búsqueda saldrá en cada tecla).
  private readonly debouncedSearch = debounced(
    () => this.filtersStore.searchTerm(),
    SEARCH_DEBOUNCE_MS,
  );

  // Todo menos la página. Nombres y valores, exactamente los del contrato de la API.
  private readonly filterParams = computed(() => {
    const search = this.debouncedSearch.value().trim();
    const categoryId = this.filtersStore.categoryFilter();

    let params = createHttpParams()
      .set('status', this.filtersStore.statusFilter())
      .set('priority', this.filtersStore.priorityFilter())
      .set('due', this.filtersStore.dueFilter())
      .set('sort_by', this.filtersStore.sortField())
      .set('order', this.filtersStore.sortDirection());

    if (search) {
      params = params.set('search', search);
    }
    if (categoryId !== 'all') {
      params = params.set('category_id', categoryId);
    }
    return params;
  });

  // La página vuelve a 1 cuando cambian los filtros, en el mismo ciclo reactivo (sin petición doble).
  protected readonly currentPage = linkedSignal({
    source: this.filterParams,
    computation: () => 1,
  });

  protected readonly tasksResource = httpResource<TaskPage>(() =>
    this.filtersStore.isReady()
      ? {
          url: `${environment.apiUrl}/tasks`,
          params: this.filterParams().set('page', this.currentPage()).set('page_size', PAGE_SIZE),
        }
      : undefined,
  );

  // httpResource vacía su valor mientras carga una petición nueva: se conserva el último
  // resultado para que la lista no desaparezca al cambiar de página o de filtro.
  protected readonly visiblePage = linkedSignal<TaskPage | undefined, TaskPage | undefined>({
    source: () => (this.tasksResource.hasValue() ? this.tasksResource.value() : undefined),
    computation: (current, previous) => current ?? previous?.value,
  });

  protected readonly hasActiveFilters = computed(
    () =>
      this.filtersStore.searchTerm().trim().length > 0 ||
      this.filtersStore.statusFilter() !== TaskStatus.All ||
      this.filtersStore.priorityFilter() !== 'all' ||
      this.filtersStore.categoryFilter() !== 'all' ||
      this.filtersStore.dueFilter() !== DueFilter.All,
  );

  constructor() {
    // Si tras borrar o completar la página actual deja de existir, se retrocede a la última.
    effect(() => {
      if (!this.tasksResource.hasValue()) {
        return;
      }
      const { totalPages } = this.tasksResource.value();
      if (totalPages > 0 && this.currentPage() > totalPages) {
        this.currentPage.set(totalPages);
      }
    });
  }

  protected onRetry(): void {
    this.tasksResource.reload();
  }

  protected resetFilters(): void {
    this.filtersStore.reset();
  }

  protected onPageChanged(page: number): void {
    this.currentPage.set(page);
  }

  protected onDeleteRequested(task: Task): void {
    this.deletingTask.set(task);
  }

  protected onDeleteCancelled(): void {
    this.deletingTask.set(null);
  }

  protected async onCompleteRequested(taskId: number): Promise<void> {
    try {
      await this.tasksStore.complete(taskId);
      this.tasksResource.reload();
    } catch (error) {
      this.notifications.error(
        describeHttpError(
          error,
          'No se ha podido completar la tarea. Inténtalo de nuevo más tarde.',
        ),
      );
    }
  }

  protected async onDeleteConfirmed(taskId: number): Promise<void> {
    this.deletingTask.set(null);
    try {
      await this.tasksStore.delete(taskId);
      this.tasksResource.reload();
    } catch (error) {
      this.notifications.error(
        describeHttpError(
          error,
          'No se ha podido eliminar la tarea. Inténtalo de nuevo más tarde.',
        ),
      );
    }
  }
}
