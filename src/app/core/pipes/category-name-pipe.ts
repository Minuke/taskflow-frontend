import { Pipe, type PipeTransform } from '@angular/core';
import type { Category } from '@core/models/category.model';

const NO_CATEGORY = 'Sin categoría';

@Pipe({
  name: 'categoryName',
})
export class CategoryNamePipe implements PipeTransform {
  transform(categoryId: number | null, categories: readonly Category[]): string {
    if (categoryId === null) {
      return NO_CATEGORY;
    }
    return categories.find((category) => category.id === categoryId)?.name ?? NO_CATEGORY;
  }
}
