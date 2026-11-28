import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { FriendlyDatePipe } from './friendly-date.pipe';

describe('FriendlyDatePipe', () => {
  const pipe = new FriendlyDatePipe();

  // La app registra el idioma en app.config.ts; el test debe hacerlo por su cuenta.
  beforeAll(() => {
    registerLocaleData(localeEs);
  });

  it('formatea la fecha en español con el mes en mayúscula inicial', () => {
    expect(pipe.transform('2026-11-28')).toBe('28 Noviembre 2026');
  });

  it('no añade ceros a los días de una cifra', () => {
    expect(pipe.transform('2026-03-05')).toBe('5 Marzo 2026');
  });

  it.each([
    ['null', null],
    ['texto vacío', ''],
  ])('devuelve texto vacío con %s', (_caso, value) => {
    expect(pipe.transform(value)).toBe('');
  });
});
