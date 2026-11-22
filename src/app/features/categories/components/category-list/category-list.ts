import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { CategoryListItem } from '@core/models/category-list-item.model';
import { CategoriesStore } from '@core/services/categories-store';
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

  protected readonly deletingCategory = signal<CategoryListItem | null>(null);
  protected readonly actionError = signal<string | null>(null);

  protected onRetry(): void {
    this.categoriesStore.reload();
  }

  protected onDeleteRequested(category: CategoryListItem): void {
    this.actionError.set(null);
    this.deletingCategory.set(category);
  }

  protected onDeleteCancelled(): void {
    this.deletingCategory.set(null);
  }

  protected async onDeleteConfirmed(categoryId: number): Promise<void> {
    this.deletingCategory.set(null);
    try {
      await this.categoriesStore.delete(categoryId);
    } catch {
      this.actionError.set('No se ha podido eliminar la categoría. Inténtalo de nuevo más tarde.');
    }
  }
}
