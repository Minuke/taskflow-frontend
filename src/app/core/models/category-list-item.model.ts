import type { Category } from './category.model';

export interface CategoryListItem extends Category {
  taskCount: number;
}
