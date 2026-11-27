import { computed, effect, inject, Service, signal, untracked } from '@angular/core';
import { DueFilter } from '@core/models/due-filter.enum';
import type { Priority } from '@core/models/priority.enum';
import { TaskStatus } from '@core/models/task-status.enum';
import { AuthStore } from '@core/services/auth-store';

// ── CONSERVA LO TUYO en este bloque (tipos, interface y DEFAULTS) ──
export type TaskSortField = 'title' | 'priority' | 'dueDate' | 'createdAt' | 'updatedAt';
export type SortDirection = 'asc' | 'desc';

interface PersistedTaskFilters {
  searchTerm: string;
  statusFilter: TaskStatus;
  priorityFilter: Priority | 'all';
  categoryFilter: number | 'all';
  dueFilter: DueFilter;
  sortField: TaskSortField;
  sortDirection: SortDirection;
}

const DEFAULTS: PersistedTaskFilters = {
  searchTerm: '',
  statusFilter: TaskStatus.All,
  priorityFilter: 'all',
  categoryFilter: 'all',
  dueFilter: DueFilter.All,
  sortField: 'updatedAt',
  sortDirection: 'desc',
};
// ── A partir de aquí, el código es nuevo ──

const STORAGE_KEY_PREFIX = 'taskflow.task-filters.';
// Clave anterior (global, sin usuario). Se elimina porque no se sabe a quién pertenecía.
const LEGACY_STORAGE_KEY = 'taskflow.task-filters';

function storageKeyFor(userId: number): string {
  return `${STORAGE_KEY_PREFIX}${userId}`;
}

@Service()
export class TaskFiltersStore {
  private readonly authStore = inject(AuthStore);

  private readonly userId = computed(() => this.authStore.user()?.id ?? null);

  // Usuario para el que ya se han cargado los filtros en los signals.
  private readonly loadedFor = signal<number | null>(null);

  // true cuando los signals contienen los filtros del usuario actual.
  readonly isReady = computed(() => {
    const userId = this.userId();
    return userId !== null && this.loadedFor() === userId;
  });

  readonly searchTerm = signal(DEFAULTS.searchTerm);
  readonly statusFilter = signal(DEFAULTS.statusFilter);
  readonly priorityFilter = signal(DEFAULTS.priorityFilter);
  readonly categoryFilter = signal(DEFAULTS.categoryFilter);
  readonly dueFilter = signal(DEFAULTS.dueFilter);
  readonly sortField = signal(DEFAULTS.sortField);
  readonly sortDirection = signal(DEFAULTS.sortDirection);

  constructor() {
    this.removeLegacyKey();

    // 1) Al cambiar el usuario (login, restauración de sesión, logout): carga sus filtros,
    //    o los valores por defecto si no hay usuario. Escribe signals, así que no rastrea nada más.
    effect(() => {
      const userId = this.userId();
      untracked(() => {
        this.apply(userId === null ? DEFAULTS : this.loadFromStorage(userId));
        this.loadedFor.set(userId);
      });
    });

    // 2) Cada cambio de filtros se guarda, pero solo cuando los signals ya son del usuario actual.
    //    Sin esa comprobación, al cambiar de A a B se podrían guardar filtros de A bajo la clave de B.
    effect(() => {
      const userId = this.userId();
      const snapshot: PersistedTaskFilters = {
        searchTerm: this.searchTerm(),
        statusFilter: this.statusFilter(),
        priorityFilter: this.priorityFilter(),
        categoryFilter: this.categoryFilter(),
        dueFilter: this.dueFilter(),
        sortField: this.sortField(),
        sortDirection: this.sortDirection(),
      };

      if (userId === null || this.loadedFor() !== userId) {
        return;
      }

      try {
        localStorage.setItem(storageKeyFor(userId), JSON.stringify(snapshot));
      } catch {
        // localStorage puede fallar (modo privado, cuota llena...). No es crítico.
      }
    });
  }

  reset(): void {
    this.apply(DEFAULTS);
  }

  private apply(filters: PersistedTaskFilters): void {
    this.searchTerm.set(filters.searchTerm);
    this.statusFilter.set(filters.statusFilter);
    this.priorityFilter.set(filters.priorityFilter);
    this.categoryFilter.set(filters.categoryFilter);
    this.dueFilter.set(filters.dueFilter);
    this.sortField.set(filters.sortField);
    this.sortDirection.set(filters.sortDirection);
  }

  private loadFromStorage(userId: number): PersistedTaskFilters {
    try {
      const raw = localStorage.getItem(storageKeyFor(userId));
      if (!raw) {
        return DEFAULTS;
      }
      return { ...DEFAULTS, ...JSON.parse(raw) };
    } catch {
      return DEFAULTS;
    }
  }

  private removeLegacyKey(): void {
    try {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      // Sin acceso a localStorage no hay nada que limpiar.
    }
  }
}
