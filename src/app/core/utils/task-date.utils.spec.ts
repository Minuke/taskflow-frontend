import { isDueToday, isOverdue, isUpcoming, todayIsoDate } from './task-date.utils';

describe('task-date.utils', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-28T10:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('todayIsoDate', () => {
    it('devuelve la fecha de hoy en formato AAAA-MM-DD', () => {
      expect(todayIsoDate()).toBe('2026-11-28');
    });

    it('usa la fecha UTC, igual que el backend', () => {
      vi.setSystemTime(new Date('2026-11-28T23:30:00Z'));

      expect(todayIsoDate()).toBe('2026-11-28');
    });
  });

  describe('isOverdue', () => {
    it.each([
      ['una fecha pasada', '2026-11-27', true],
      ['hoy', '2026-11-28', false],
      ['una fecha futura', '2026-11-29', false],
      ['sin fecha', null, false],
    ])('con %s devuelve %s', (_caso, dueDate, expected) => {
      expect(isOverdue(dueDate)).toBe(expected);
    });
  });

  describe('isDueToday', () => {
    it.each([
      ['una fecha pasada', '2026-11-27', false],
      ['hoy', '2026-11-28', true],
      ['una fecha futura', '2026-11-29', false],
      ['sin fecha', null, false],
    ])('con %s devuelve %s', (_caso, dueDate, expected) => {
      expect(isDueToday(dueDate)).toBe(expected);
    });
  });

  describe('isUpcoming', () => {
    it.each([
      ['una fecha pasada', '2026-11-27', false],
      ['hoy', '2026-11-28', false],
      ['una fecha futura', '2026-11-29', true],
      ['sin fecha', null, false],
    ])('con %s devuelve %s', (_caso, dueDate, expected) => {
      expect(isUpcoming(dueDate)).toBe(expected);
    });
  });
});
