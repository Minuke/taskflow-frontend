import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';
import { mapSubmitError, toFieldServerError } from '@core/utils/form-errors.util';

function unprocessable(errors?: { field: string; message: string }[]): HttpErrorResponse {
  return new HttpErrorResponse({
    status: 422,
    error: { detail: 'Los datos enviados no son válidos.', errors },
  });
}

describe('form-errors.util', () => {
  const fallback = 'No se ha podido guardar.';

  const buildForm = () =>
    TestBed.runInInjectionContext(() => form(signal({ name: '', email: '' })));

  describe('toFieldServerError', () => {
    it('crea un error de tipo "server" asociado al campo', () => {
      const tree = buildForm();

      const error = toFieldServerError(tree.email, 'Email repetido.');

      expect(error.kind).toBe('server');
      expect(error.message).toBe('Email repetido.');
      expect(error.fieldTree).toBe(tree.email);
    });
  });

  describe('mapSubmitError', () => {
    it('asigna cada error 422 a su campo', () => {
      const tree = buildForm();
      const error = unprocessable([
        { field: 'name', message: 'Este campo es obligatorio.' },
        { field: 'email', message: 'Introduce un email válido.' },
      ]);

      const result = mapSubmitError(error, { name: tree.name, email: tree.email }, fallback);

      expect(result.formMessage).toBeNull();
      expect(result.fieldErrors.map((e) => e.message)).toEqual([
        'Este campo es obligatorio.',
        'Introduce un email válido.',
      ]);
      expect(result.fieldErrors[0].fieldTree).toBe(tree.name);
      expect(result.fieldErrors[1].fieldTree).toBe(tree.email);
    });

    it('envía al formulario los errores de campos que no existen en él', () => {
      const tree = buildForm();
      const error = unprocessable([
        { field: 'name', message: 'Muy corto.' },
        { field: 'otro', message: 'Dato no válido.' },
        { field: 'mas', message: 'Falta algo.' },
      ]);

      const result = mapSubmitError(error, { name: tree.name }, fallback);

      expect(result.fieldErrors).toHaveLength(1);
      expect(result.formMessage).toBe('Dato no válido. Falta algo.');
    });

    it('no confunde un campo con propiedades heredadas de Object', () => {
      const tree = buildForm();
      const error = unprocessable([{ field: 'toString', message: 'Raro.' }]);

      const result = mapSubmitError(error, { name: tree.name }, fallback);

      expect(result.fieldErrors).toEqual([]);
      expect(result.formMessage).toBe('Raro.');
    });

    it('usa el mensaje general si el 422 no trae errores por campo', () => {
      const tree = buildForm();

      const result = mapSubmitError(unprocessable(), { name: tree.name }, fallback);

      expect(result.fieldErrors).toEqual([]);
      expect(result.formMessage).toBe('Los datos enviados no son válidos.');
    });

    it('trata como mensaje general los errores que no son 422', () => {
      const tree = buildForm();
      const error = new HttpErrorResponse({ status: 409, error: { detail: 'Conflicto.' } });

      const result = mapSubmitError(error, { name: tree.name }, fallback);

      expect(result.fieldErrors).toEqual([]);
      expect(result.formMessage).toBe('Conflicto.');
    });

    it('usa el texto por defecto si el error no es HTTP', () => {
      const result = mapSubmitError(new Error('raro'), {}, fallback);

      expect(result).toEqual({ fieldErrors: [], formMessage: fallback });
    });
  });
});
