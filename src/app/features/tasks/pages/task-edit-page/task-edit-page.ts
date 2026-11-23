import { Location } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import type { Task } from '@core/models/task.model';
import { hasHttpStatus } from '@core/utils/http-error.util';
import { environment } from '@env/environment';
import { TaskForm } from '@features/tasks/components/task-form/task-form';
import { SkeletonList } from '@shared/components/skeleton-list/skeleton-list';

@Component({
  selector: 'app-task-edit-page',
  imports: [TaskForm, SkeletonList],
  templateUrl: './task-edit-page.html',
  styleUrl: './task-edit-page.scss',
})
export class TaskEditPage {
  readonly id = input.required<string>();
  readonly returnTo = input<string>();

  private readonly location = inject(Location);
  private readonly router = inject(Router);

  protected readonly taskResource = httpResource<Task>(
    () => `${environment.apiUrl}/tasks/${this.id()}`,
  );

  protected readonly notFound = computed(() => hasHttpStatus(this.taskResource.error(), 404));

  protected async onSaved(): Promise<void> {
    await this.router.navigateByUrl(this.returnTo() ?? '/tasks');
  }

  protected onCancelled(): void {
    this.location.back();
  }

  protected goBack(): void {
    this.location.back();
  }
}
