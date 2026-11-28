import type { Category } from '@core/models/category.model';

// Datos de prueba válidos por defecto; cada test sobrescribe solo lo que le importa.
export function buildCategory(overrides: Partial<Category> = {}): Category {
  return {
    id: 1,
    name: 'Trabajo',
    description: null,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}
