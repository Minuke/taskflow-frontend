import { Location } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Category } from '@core/models/category.model';
import type { TaskPage } from '@core/models/task-page.model';
import { FriendlyDatePipe } from '@core/pipes/friendly-date.pipe';
import { hasHttpStatus } from '@core/utils/http-error.util';
import { environment } from '@env/environment';
import { SkeletonList } from '@shared/components/skeleton-list/skeleton-list';

const CHIPS_PAGE_SIZE = 100;

@Component({
  selector: 'app-category-detail-page',
  imports: [RouterLink, FriendlyDatePipe, SkeletonList],
  templateUrl: './category-detail-page.html',
  styleUrl: './category-detail-page.scss',
})
export class CategoryDetailPage {
  readonly id = input.required<string>();

  private readonly location = inject(Location);

  protected readonly categoryResource = httpResource<Category>(
    () => `${environment.apiUrl}/categories/${this.id()}`,
  );

  // Tareas de la categoría con el mismo endpoint de listado, filtrado en servidor.
  private readonly tasksResource = httpResource<TaskPage>(() => ({
    url: `${environment.apiUrl}/tasks`,
    params: { category_id: this.id(), page_size: CHIPS_PAGE_SIZE },
  }));

  protected readonly notFound = computed(() => hasHttpStatus(this.categoryResource.error(), 404));

  protected readonly associatedTasks = computed(() =>
    this.tasksResource.hasValue() ? this.tasksResource.value().items : [],
  );

  protected readonly totalTasks = computed(() =>
    this.tasksResource.hasValue() ? this.tasksResource.value().total : 0,
  );

  protected goBack(): void {
    this.location.back();
  }
}
