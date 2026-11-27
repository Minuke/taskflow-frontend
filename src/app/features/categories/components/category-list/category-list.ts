import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { CategoryListItem } from '@core/models/category-list-item.model';
import { CategoriesStore } from '@core/services/categories-store';
import { NotificationsStore } from '@core/services/notifications-store';
import { describeHttpError } from '@core/utils/http-error.util';
import { ConfirmDialog } from '@shared/components/confirm-dialog/confirm-dialog';
import { SkeletonList } from '@shared/components/skeleton-list/skeleton-list';

@Component({
  selector: 'app-category-list',
  imports: [RouterLink, ConfirmDialog, SkeletonList],
  templateUrl: './category-list.html',
  styleUrl: './category-list.scss',
})
export class CategoryList {
  protected readonly categoriesStore = inject(CategoriesStore);
  private readonly notifications = inject(NotificationsStore);

  protected readonly deletingCategory = signal<CategoryListItem | null>(null);

  protected onRetry(): void {
    this.categoriesStore.reload();
  }

  protected onDeleteRequested(category: CategoryListItem): void {
    this.deletingCategory.set(category);
  }

  protected onDeleteCancelled(): void {
    this.deletingCategory.set(null);
  }

  protected async onDeleteConfirmed(categoryId: number): Promise<void> {
    this.deletingCategory.set(null);
    try {
      await this.categoriesStore.delete(categoryId);
    } catch (error) {
      this.notifications.error(
        describeHttpError(
          error,
          'No se ha podido eliminar la categoría. Inténtalo de nuevo más tarde.',
        ),
      );
    }
  }
}
