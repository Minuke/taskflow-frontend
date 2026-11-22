import { Location } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import type { Category } from '@core/models/category.model';
import { hasHttpStatus } from '@core/utils/http-error.util';
import { environment } from '@env/environment';
import { CategoryForm } from '@features/categories/components/category-form/category-form';
import { SkeletonList } from '@shared/components/skeleton-list/skeleton-list';

@Component({
  selector: 'app-category-edit-page',
  imports: [CategoryForm, SkeletonList],
  templateUrl: './category-edit-page.html',
  styleUrl: './category-edit-page.scss',
})
export class CategoryEditPage {
  readonly id = input.required<string>();

  private readonly location = inject(Location);
  private readonly router = inject(Router);

  protected readonly categoryResource = httpResource<Category>(
    () => `${environment.apiUrl}/categories/${this.id()}`,
  );

  protected readonly notFound = computed(() => hasHttpStatus(this.categoryResource.error(), 404));

  protected async onSaved(): Promise<void> {
    await this.router.navigate(['/categories']);
  }

  protected onCancelled(): void {
    this.location.back();
  }

  protected goBack(): void {
    this.location.back();
  }
}
