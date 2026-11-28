import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DueFilter } from '@core/models/due-filter.enum';
import { Priority } from '@core/models/priority.enum';
import { TaskStatus } from '@core/models/task-status.enum';
import type { User } from '@core/models/user.model';
import { buildUser } from '../../../testing/factories';
import { AuthStore } from './auth-store';
import { TaskFiltersStore } from './task-filters-store';

const keyFor = (userId: number) => `taskflow.task-filters.${userId}`;

describe('TaskFiltersStore', () => {
  const user = signal<User | null>(null);

  const storedFilters = {
    searchTerm: 'informe',
    statusFilter: TaskStatus.Pending,
    priorityFilter: Priority.High,
    categoryFilter: 3,
    dueFilter: DueFilter.Overdue,
    sortField: 'title',
    sortDirection: 'asc',
  };

  let store: TaskFiltersStore;

  // Entra el usuario indicado y deja que los efectos terminen.
  function signIn(id: number): void {
    user.set(buildUser({ id }));
    TestBed.tick();
  }

  beforeEach(() => {
    localStorage.clear();
    user.set(null);
    TestBed.configureTestingModule({
      providers: [{ provide: AuthStore, useValue: { user } }],
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('estado inicial', () => {
    beforeEach(() => {
      store = TestBed.inject(TaskFiltersStore);
      TestBed.tick();
    });

    it('arranca con los valores por defecto', () => {
      expect(store.searchTerm()).toBe('');
      expect(store.statusFilter()).toBe(TaskStatus.All);
      expect(store.priorityFilter()).toBe('all');
      expect(store.categoryFilter()).toBe('all');
      expect(store.dueFilter()).toBe(DueFilter.All);
      expect(store.sortField()).toBe('updatedAt');
      expect(store.sortDirection()).toBe('desc');
    });

    it('no está listo hasta conocer al usuario', () => {
      expect(store.isReady()).toBe(false);
    });

    it('no guarda nada sin usuario', () => {
      store.searchTerm.set('algo');
      TestBed.tick();

      expect(localStorage.length).toBe(0);
    });
  });

  describe('al iniciar sesión', () => {
    it('queda listo con los valores por defecto si no había nada guardado', () => {
      store = TestBed.inject(TaskFiltersStore);

      signIn(1);

      expect(store.isReady()).toBe(true);
      expect(store.statusFilter()).toBe(TaskStatus.All);
    });

    it('carga los filtros guardados de ese usuario', () => {
      localStorage.setItem(keyFor(1), JSON.stringify(storedFilters));
      store = TestBed.inject(TaskFiltersStore);

      signIn(1);

      expect(store.isReady()).toBe(true);
      expect(store.searchTerm()).toBe('informe');
      expect(store.statusFilter()).toBe(TaskStatus.Pending);
      expect(store.priorityFilter()).toBe(Priority.High);
      expect(store.categoryFilter()).toBe(3);
      expect(store.dueFilter()).toBe(DueFilter.Overdue);
      expect(store.sortField()).toBe('title');
      expect(store.sortDirection()).toBe('asc');
    });

    it('completa con valores por defecto los campos que faltan', () => {
      localStorage.setItem(keyFor(1), JSON.stringify({ searchTerm: 'solo esto' }));
      store = TestBed.inject(TaskFiltersStore);

      signIn(1);

      expect(store.searchTerm()).toBe('solo esto');
      expect(store.statusFilter()).toBe(TaskStatus.All);
      expect(store.sortField()).toBe('updatedAt');
    });

    it('usa los valores por defecto si lo guardado no es JSON válido', () => {
      localStorage.setItem(keyFor(1), '{esto no es json');
      store = TestBed.inject(TaskFiltersStore);

      signIn(1);

      expect(store.isReady()).toBe(true);
      expect(store.searchTerm()).toBe('');
    });

    it('elimina la clave antigua que no distinguía usuarios', () => {
      localStorage.setItem('taskflow.task-filters', JSON.stringify(storedFilters));

      TestBed.inject(TaskFiltersStore);

      expect(localStorage.getItem('taskflow.task-filters')).toBeNull();
    });
  });

  describe('persistencia', () => {
    beforeEach(() => {
      store = TestBed.inject(TaskFiltersStore);
      signIn(1);
    });

    it('guarda los cambios bajo la clave del usuario', () => {
      store.statusFilter.set(TaskStatus.Completed);
      store.categoryFilter.set(5);
      TestBed.tick();

      const saved = JSON.parse(localStorage.getItem(keyFor(1)) ?? '{}');
      expect(saved.statusFilter).toBe(TaskStatus.Completed);
      expect(saved.categoryFilter).toBe(5);
    });

    it('reset vuelve a los valores por defecto y los guarda', () => {
      store.searchTerm.set('algo');
      store.priorityFilter.set(Priority.Low);
      TestBed.tick();

      store.reset();
      TestBed.tick();

      expect(store.searchTerm()).toBe('');
      expect(store.priorityFilter()).toBe('all');
      const saved = JSON.parse(localStorage.getItem(keyFor(1)) ?? '{}');
      expect(saved.searchTerm).toBe('');
      expect(saved.priorityFilter).toBe('all');
    });

    it('sigue funcionando si localStorage no permite escribir', () => {
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('cuota llena');
      });

      expect(() => {
        store.searchTerm.set('algo');
        TestBed.tick();
      }).not.toThrow();
      expect(store.searchTerm()).toBe('algo');
    });
  });

  describe('cambio de usuario', () => {
    beforeEach(() => {
      localStorage.setItem(keyFor(1), JSON.stringify({ searchTerm: 'del usuario 1' }));
      localStorage.setItem(keyFor(2), JSON.stringify({ searchTerm: 'del usuario 2' }));
      store = TestBed.inject(TaskFiltersStore);
    });

    it('cada usuario recupera sus propios filtros', () => {
      signIn(1);
      expect(store.searchTerm()).toBe('del usuario 1');

      signIn(2);
      expect(store.searchTerm()).toBe('del usuario 2');
    });

    it('los filtros de un usuario nunca se guardan bajo la clave de otro', () => {
      signIn(1);
      store.searchTerm.set('cambiado por el usuario 1');
      TestBed.tick();

      signIn(2);

      expect(JSON.parse(localStorage.getItem(keyFor(2)) ?? '{}').searchTerm).toBe('del usuario 2');
      expect(JSON.parse(localStorage.getItem(keyFor(1)) ?? '{}').searchTerm).toBe(
        'cambiado por el usuario 1',
      );
    });

    it('al cerrar sesión vuelve a los valores por defecto sin borrar lo guardado', () => {
      signIn(1);

      user.set(null);
      TestBed.tick();

      expect(store.isReady()).toBe(false);
      expect(store.searchTerm()).toBe('');
      expect(localStorage.getItem(keyFor(1))).not.toBeNull();
    });

    it('al volver a entrar recupera los filtros guardados', () => {
      signIn(1);
      user.set(null);
      TestBed.tick();

      signIn(1);

      expect(store.searchTerm()).toBe('del usuario 1');
    });
  });
});
