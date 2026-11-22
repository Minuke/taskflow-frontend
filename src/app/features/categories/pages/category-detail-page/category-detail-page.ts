import { Location } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Category } from '@core/models/category.model';
import { FriendlyDatePipe } from '@core/pipes/friendly-date.pipe';
import { TasksStore } from '@core/services/tasks-store';
import { hasHttpStatus } from '@core/utils/http-error.util';
import { environment } from '@env/environment';
import { SkeletonList } from '@shared/components/skeleton-list/skeleton-list';

@Component({
  selector: 'app-category-detail-page',
  imports: [RouterLink, FriendlyDatePipe, SkeletonList],
  templateUrl: './category-detail-page.html',
  styleUrl: './category-detail-page.scss',
})
export class CategoryDetailPage {
  readonly id = input.required<string>();

  private readonly location = inject(Location);
  private readonly tasksStore = inject(TasksStore);

  protected readonly categoryResource = httpResource<Category>(
    () => `${environment.apiUrl}/categories/${this.id()}`,
  );

  protected readonly notFound = computed(() => hasHttpStatus(this.categoryResource.error(), 404));

  protected readonly associatedTasks = computed(() =>
    this.tasksStore.userTasks().filter((task) => task.categoryId === Number(this.id())),
  );

  protected goBack(): void {
    this.location.back();
  }
}
