import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { Category } from '@core/models/category.model';
import { DueFilter } from '@core/models/due-filter.enum';
import { Priority } from '@core/models/priority.enum';
import { TaskStatus } from '@core/models/task-status.enum';
import {
  clickButton,
  queryAll,
  queryOne,
  selectOption,
  textOf,
  typeInto,
} from '../../../../../testing/dom';
import { buildCategory } from '../../../../../testing/factories';
import { type SortDirection, TaskFiltersPanel, type TaskSortField } from './task-filters-panel';

interface PanelInputs {
  categories: Category[];
  searchTerm: string;
  statusFilter: TaskStatus;
  priorityFilter: Priority | 'all';
  categoryFilter: number | 'all';
  dueFilter: DueFilter;
  sortField: TaskSortField;
  sortDirection: SortDirection;
  hasActiveFilters: boolean;
}

const DEFAULT_INPUTS: PanelInputs = {
  categories: [],
  searchTerm: '',
  statusFilter: TaskStatus.All,
  priorityFilter: 'all',
  categoryFilter: 'all',
  dueFilter: DueFilter.All,
  sortField: 'updatedAt',
  sortDirection: 'desc',
  hasActiveFilters: false,
};

describe('TaskFiltersPanel', () => {
  let fixture: ComponentFixture<TaskFiltersPanel>;

  async function render(overrides: Partial<PanelInputs> = {}): Promise<void> {
    fixture = TestBed.createComponent(TaskFiltersPanel);
    await update(overrides, { ...DEFAULT_INPUTS });
  }

  async function update(overrides: Partial<PanelInputs>, base?: PanelInputs): Promise<void> {
    const inputs = { ...(base ?? DEFAULT_INPUTS), ...overrides };
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    await fixture.whenStable();
  }

  const summaries = () => queryAll(fixture, '.filter-accordion-summary').map(textOf);
  const accordions = () => queryAll(fixture, '.filter-accordion');
  const resetButton = () => queryOne<HTMLButtonElement>(fixture, '.filter-reset-btn');

  describe('resumen de cada filtro', () => {
    it('muestra los valores por defecto', async () => {
      await render();

      expect(summaries()).toEqual([
        'Estado: Todas',
        'Prioridad: Todas',
        'Categoría: Todas',
        'Fecha: Todas',
        'Ordenar: Modificación (↓)',
      ]);
    });

    it('refleja los filtros aplicados', async () => {
      await render({
        statusFilter: TaskStatus.Completed,
        priorityFilter: Priority.High,
        dueFilter: DueFilter.Overdue,
        sortField: 'title',
        sortDirection: 'asc',
      });

      expect(summaries()).toEqual([
        'Estado: Completadas',
        'Prioridad: Alta',
        'Categoría: Todas',
        'Fecha: Vencidas',
        'Ordenar: Título (↑)',
      ]);
    });

    it('muestra el nombre de la categoría filtrada', async () => {
      await render({
        categories: [buildCategory({ id: 3, name: 'Estudios' })],
        categoryFilter: 3,
      });

      expect(summaries()[2]).toBe('Categoría: Estudios');
    });

    it('si la categoría filtrada ya no existe muestra "Todas"', async () => {
      await render({ categories: [buildCategory({ id: 3 })], categoryFilter: 99 });

      expect(summaries()[2]).toBe('Categoría: Todas');
    });

    it('resalta solo los filtros distintos del valor por defecto', async () => {
      await render({ statusFilter: TaskStatus.Pending, dueFilter: DueFilter.Today });

      expect(
        accordions().map((accordion) => accordion.classList.contains('filter-accordion-active')),
      ).toEqual([true, false, false, true, false]);
    });
  });

  describe('opciones', () => {
    it('la lista de categorías ofrece "Todas" y una opción por categoría', async () => {
      await render({
        categories: [
          buildCategory({ id: 1, name: 'Trabajo' }),
          buildCategory({ id: 2, name: 'Casa' }),
        ],
      });

      expect(
        queryAll(fixture, '#task-category-select option').map((option) => textOf(option)),
      ).toEqual(['Todas', 'Trabajo', 'Casa']);
    });

    it('los selects muestran el valor recibido', async () => {
      await render({
        statusFilter: TaskStatus.Pending,
        priorityFilter: Priority.Low,
        dueFilter: DueFilter.NoDate,
        sortField: 'dueDate',
      });

      expect(queryOne<HTMLSelectElement>(fixture, '#task-status-select')?.value).toBe('pending');
      expect(queryOne<HTMLSelectElement>(fixture, '#task-priority-select')?.value).toBe('low');
      expect(queryOne<HTMLSelectElement>(fixture, '#task-due-select')?.value).toBe('noDate');
      expect(queryOne<HTMLSelectElement>(fixture, '#task-sort-select')?.value).toBe('dueDate');
    });

    it('el buscador muestra el texto recibido', async () => {
      await render({ searchTerm: 'informe' });

      expect(queryOne<HTMLInputElement>(fixture, 'input[type="text"]')?.value).toBe('informe');
    });
  });

  describe('eventos', () => {
    beforeEach(async () => {
      await render({
        categories: [buildCategory({ id: 12, name: 'Trabajo' })],
        hasActiveFilters: true,
      });
    });

    it('al escribir en el buscador emite el texto', async () => {
      const emitted = vi.fn();
      fixture.componentInstance.searchChanged.subscribe(emitted);

      await typeInto(fixture, 'input[type="text"]', 'informe');

      expect(emitted).toHaveBeenCalledExactlyOnceWith('informe');
    });

    it('al cambiar el estado emite el nuevo estado', async () => {
      const emitted = vi.fn();
      fixture.componentInstance.statusChanged.subscribe(emitted);

      await selectOption(fixture, '#task-status-select', 'completed');

      expect(emitted).toHaveBeenCalledExactlyOnceWith(TaskStatus.Completed);
    });

    it('al cambiar la prioridad emite la prioridad', async () => {
      const emitted = vi.fn();
      fixture.componentInstance.priorityChanged.subscribe(emitted);

      await selectOption(fixture, '#task-priority-select', 'high');

      expect(emitted).toHaveBeenCalledExactlyOnceWith(Priority.High);
    });

    it('al elegir "Todas" en prioridad emite "all"', async () => {
      const emitted = vi.fn();
      fixture.componentInstance.priorityChanged.subscribe(emitted);

      await selectOption(fixture, '#task-priority-select', 'all');

      expect(emitted).toHaveBeenCalledExactlyOnceWith('all');
    });

    it('al cambiar la categoría emite su id como número', async () => {
      const emitted = vi.fn();
      fixture.componentInstance.categoryChanged.subscribe(emitted);

      await selectOption(fixture, '#task-category-select', '12');

      expect(emitted).toHaveBeenCalledExactlyOnceWith(12);
    });

    it('al elegir "Todas" en categoría emite "all"', async () => {
      const emitted = vi.fn();
      fixture.componentInstance.categoryChanged.subscribe(emitted);

      await selectOption(fixture, '#task-category-select', 'all');

      expect(emitted).toHaveBeenCalledExactlyOnceWith('all');
    });

    it('al cambiar la fecha emite el filtro de fecha', async () => {
      const emitted = vi.fn();
      fixture.componentInstance.dueChanged.subscribe(emitted);

      await selectOption(fixture, '#task-due-select', 'overdue');

      expect(emitted).toHaveBeenCalledExactlyOnceWith(DueFilter.Overdue);
    });

    it('al cambiar el campo de orden emite el campo', async () => {
      const emitted = vi.fn();
      fixture.componentInstance.sortFieldChanged.subscribe(emitted);

      await selectOption(fixture, '#task-sort-select', 'priority');

      expect(emitted).toHaveBeenCalledExactlyOnceWith('priority');
    });

    it('el botón de dirección emite el cambio de sentido', async () => {
      const emitted = vi.fn();
      fixture.componentInstance.sortDirectionToggled.subscribe(emitted);

      await clickButton(fixture, '↓');

      expect(emitted).toHaveBeenCalledOnce();
    });

    it('"Limpiar filtros" emite la petición de reinicio', async () => {
      const emitted = vi.fn();
      fixture.componentInstance.resetRequested.subscribe(emitted);

      await clickButton(fixture, 'Limpiar filtros');

      expect(emitted).toHaveBeenCalledOnce();
    });
  });

  describe('botón de dirección', () => {
    it('muestra ↑ en orden ascendente y ↓ en descendente', async () => {
      await render({ sortDirection: 'asc' });
      expect(textOf(queryOne(fixture, '.filter-sort-direction'))).toBe('↑');

      await update({ sortDirection: 'desc' });
      expect(textOf(queryOne(fixture, '.filter-sort-direction'))).toBe('↓');
    });
  });

  describe('limpiar filtros', () => {
    it('está desactivado si no hay filtros activos', async () => {
      await render({ hasActiveFilters: false });

      expect(resetButton()?.disabled).toBe(true);
    });

    it('está activado si hay filtros activos', async () => {
      await render({ hasActiveFilters: true });

      expect(resetButton()?.disabled).toBe(false);
    });
  });

  describe('indicador de filtros activos', () => {
    it('aparece en el botón "Filtros" solo si hay filtros activos', async () => {
      await render({ hasActiveFilters: false });
      expect(queryOne(fixture, '.filter-dot')).toBeNull();

      await update({ hasActiveFilters: true });
      expect(queryOne(fixture, '.filter-dot')).not.toBeNull();
    });
  });

  describe('paneles plegables', () => {
    const openStates = () =>
      queryAll(fixture, '.filter-accordion-summary').map((b) => b.getAttribute('aria-expanded'));

    beforeEach(async () => {
      await render();
    });

    it('al inicio solo está abierto el de ordenación', () => {
      expect(openStates()).toEqual(['false', 'false', 'false', 'false', 'true']);
      expect(queryAll(fixture, '.filter-accordion-content-open')).toHaveLength(1);
    });

    it('al pulsar un resumen se abre ese panel sin tocar los demás', async () => {
      await clickButton(fixture, 'Estado: Todas');

      expect(openStates()).toEqual(['true', 'false', 'false', 'false', 'true']);
    });

    it('al pulsarlo otra vez se cierra', async () => {
      await clickButton(fixture, 'Prioridad: Todas');
      await clickButton(fixture, 'Prioridad: Todas');

      expect(openStates()).toEqual(['false', 'false', 'false', 'false', 'true']);
    });

    it('cada resumen controla su propio panel', async () => {
      await clickButton(fixture, 'Categoría: Todas');
      await clickButton(fixture, 'Fecha: Todas');
      await clickButton(fixture, 'Ordenar: Modificación (↓)');

      expect(openStates()).toEqual(['false', 'false', 'true', 'true', 'false']);
    });
  });

  describe('panel móvil', () => {
    it('empieza cerrado y el botón "Filtros" lo abre y lo cierra', async () => {
      await render();
      const panel = () => queryOne(fixture, '.task-filters-panel');
      expect(panel()?.classList).not.toContain('task-filters-panel-open');

      await clickButton(fixture, 'Filtros');
      expect(panel()?.classList).toContain('task-filters-panel-open');

      await clickButton(fixture, 'Filtros');
      expect(panel()?.classList).not.toContain('task-filters-panel-open');
    });
  });
});
