import { Location } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Priority } from '@core/models/priority.enum';
import type { Task } from '@core/models/task.model';
import { CategoryNamePipe } from '@core/pipes/category-name.pipe';
import { FriendlyDatePipe } from '@core/pipes/friendly-date.pipe';
import { PriorityLabelPipe } from '@core/pipes/priority-label.pipe';
import { CategoriesStore } from '@core/services/categories-store';
import { NotificationsStore } from '@core/services/notifications-store';
import { TasksStore } from '@core/services/tasks-store';
import { describeHttpError, hasHttpStatus } from '@core/utils/http-error.util';
import { mediaUrl } from '@core/utils/media-url.util';
import { environment } from '@env/environment';
import { ConfirmDialog } from '@shared/components/confirm-dialog/confirm-dialog';
import { SkeletonList } from '@shared/components/skeleton-list/skeleton-list';

@Component({
  selector: 'app-task-detail-page',
  imports: [
    RouterLink,
    PriorityLabelPipe,
    FriendlyDatePipe,
    ConfirmDialog,
    SkeletonList,
    CategoryNamePipe,
  ],
  templateUrl: './task-detail-page.html',
  styleUrl: './task-detail-page.scss',
})
export class TaskDetailPage {
  readonly id = input.required<string>();
  readonly returnTo = input<string>();

  private readonly location = inject(Location);
  private readonly router = inject(Router);
  private readonly tasksStore = inject(TasksStore);
  protected readonly categoriesStore = inject(CategoriesStore);
  private readonly notifications = inject(NotificationsStore);

  protected readonly Priority = Priority;
  protected readonly showDeleteConfirm = signal(false);

  protected readonly taskResource = httpResource<Task>(
    () => `${environment.apiUrl}/tasks/${this.id()}`,
  );

  protected readonly notFound = computed(() => hasHttpStatus(this.taskResource.error(), 404));
  protected readonly effectiveReturnTo = computed(() => this.returnTo() ?? '/tasks');

  protected readonly imageUrl = computed(() => {
    const image = this.taskResource.hasValue() ? this.taskResource.value().image : null;
    return image === null ? null : mediaUrl(image);
  });

  protected goBack(): void {
    this.location.back();
  }

  protected onDeleteRequested(): void {
    this.showDeleteConfirm.set(true);
  }

  protected onDeleteCancelled(): void {
    this.showDeleteConfirm.set(false);
  }

  protected async onDeleteConfirmed(): Promise<void> {
    this.showDeleteConfirm.set(false);
    try {
      await this.tasksStore.delete(Number(this.id()));
    } catch (error) {
      this.notifications.error(
        describeHttpError(
          error,
          'No se ha podido eliminar la tarea. Inténtalo de nuevo más tarde.',
        ),
      );
      return;
    }
    await this.router.navigateByUrl(this.effectiveReturnTo());
  }

  protected async onComplete(): Promise<void> {
    try {
      await this.tasksStore.complete(Number(this.id()));
    } catch (error) {
      this.notifications.error(
        describeHttpError(
          error,
          'No se ha podido completar la tarea. Inténtalo de nuevo más tarde.',
        ),
      );
      return;
    }
    await this.router.navigateByUrl(this.effectiveReturnTo());
  }
}
