import type { Category } from '@core/models/category.model';
import type { CategoryListItem } from '@core/models/category-list-item.model';
import type { DashboardStats } from '@core/models/dashboard-stats.model';
import { Priority } from '@core/models/priority.enum';
import type { Task } from '@core/models/task.model';
import type { User } from '@core/models/user.model';

const TIMESTAMP = '2026-01-01T00:00:00Z';

// Datos de prueba válidos por defecto; cada test sobrescribe solo lo que le importa.
export function buildCategory(overrides: Partial<Category> = {}): Category {
  return {
    id: 1,
    name: 'Trabajo',
    description: null,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    ...overrides,
  };
}

export function buildCategoryListItem(overrides: Partial<CategoryListItem> = {}): CategoryListItem {
  return { ...buildCategory(), taskCount: 0, ...overrides };
}

export function buildTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 1,
    title: 'Preparar informe',
    description: null,
    priority: Priority.Medium,
    estimatedHours: 2,
    completed: false,
    dueDate: null,
    image: null,
    categoryId: null,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    ...overrides,
  };
}

export function buildUser(overrides: Partial<User> = {}): User {
  return {
    id: 1,
    name: 'Ana',
    email: 'ana@example.com',
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    ...overrides,
  };
}

export function buildDashboardStats(overrides: Partial<DashboardStats> = {}): DashboardStats {
  return { total: 10, completed: 4, pending: 6, highPriorityCount: 2, dueToday: 1, ...overrides };
}
