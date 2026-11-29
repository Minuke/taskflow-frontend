import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { queryAll, queryOne, textOf } from '../../../../../testing/dom';
import { buildDashboardStats } from '../../../../../testing/factories';
import { DashboardSummary } from './dashboard-summary';

describe('DashboardSummary', () => {
  let fixture: ComponentFixture<DashboardSummary>;

  const cards = () =>
    queryAll(fixture, '.summary-card').map((card) => [
      textOf(card.querySelector('.summary-label')),
      textOf(card.querySelector('.summary-value')),
    ]);

  beforeEach(async () => {
    fixture = TestBed.createComponent(DashboardSummary);
    fixture.componentRef.setInput(
      'stats',
      buildDashboardStats({
        total: 12,
        completed: 5,
        pending: 7,
        highPriorityCount: 3,
        dueToday: 2,
      }),
    );
    await fixture.whenStable();
  });

  it('muestra cada contador con su etiqueta, en orden', () => {
    expect(cards()).toEqual([
      ['Total', '12'],
      ['Completadas', '5'],
      ['Pendientes', '7'],
      ['Prioritarias', '3'],
      ['Vencen hoy', '2'],
    ]);
  });

  it('resalta solo la tarjeta de prioritarias', () => {
    expect(textOf(queryOne(fixture, '.summary-card-warning .summary-label'))).toBe('Prioritarias');
    expect(queryAll(fixture, '.summary-card-warning')).toHaveLength(1);
  });

  it('se actualiza si cambian las estadísticas', async () => {
    fixture.componentRef.setInput('stats', buildDashboardStats({ total: 99 }));
    await fixture.whenStable();

    expect(cards()[0]).toEqual(['Total', '99']);
  });
});
