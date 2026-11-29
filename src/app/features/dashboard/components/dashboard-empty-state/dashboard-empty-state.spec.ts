import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { queryOne, textOf } from '../../../../../testing/dom';
import { DashboardEmptyState } from './dashboard-empty-state';

describe('DashboardEmptyState', () => {
  let fixture: ComponentFixture<DashboardEmptyState>;

  beforeEach(async () => {
    fixture = TestBed.createComponent(DashboardEmptyState);
    await fixture.whenStable();
  });

  it('explica que todavía no hay tareas', () => {
    expect(textOf(queryOne(fixture, 'h3'))).toBe('Todavía no tienes tareas');
  });

  it('ofrece un enlace para crear la primera tarea', () => {
    const link = queryOne<HTMLAnchorElement>(fixture, 'a');

    expect(textOf(link)).toBe('+ Crear tarea');
    expect(link?.getAttribute('href')).toBe('/tasks/new');
  });
});
