import type { FieldTree } from '@angular/forms/signals';
import { describeHttpError, getApiFieldErrors, hasHttpStatus } from '@core/utils/http-error.util';

export interface FieldServerError {
  kind: string;
  message: string;
  fieldTree: FieldTree<unknown>;
}

export interface SubmitErrorMapping {
  fieldErrors: FieldServerError[];
  formMessage: string | null;
}

export function toFieldServerError(
  fieldTree: FieldTree<unknown>,
  message: string,
): FieldServerError {
  const error: FieldServerError = { kind: 'server', message, fieldTree };
  return error;
}

// Convierte el error de un envío en errores por campo (422 con "errors") o en un mensaje del formulario.
export function mapSubmitError(
  error: unknown,
  fields: Readonly<Record<string, FieldTree<unknown>>>,
  fallback: string,
): SubmitErrorMapping {
  const fieldErrors: FieldServerError[] = [];
  const unmatched: string[] = [];

  if (hasHttpStatus(error, 422)) {
    for (const apiError of getApiFieldErrors(error)) {
      const fieldTree = Object.hasOwn(fields, apiError.field) ? fields[apiError.field] : undefined;
      if (fieldTree === undefined) {
        unmatched.push(apiError.message);
      } else {
        fieldErrors.push(toFieldServerError(fieldTree, apiError.message));
      }
    }
  }

  const hasDetails = fieldErrors.length > 0 || unmatched.length > 0;
  const formMessage = hasDetails ? unmatched.join(' ') || null : describeHttpError(error, fallback);

  const mapping: SubmitErrorMapping = { fieldErrors, formMessage };
  return mapping;
}
