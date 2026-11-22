import { HttpErrorResponse } from '@angular/common/http';

export function hasHttpStatus(error: unknown, status: number): boolean {
  // Un resource puede entregar el error envuelto en un Error cuya "cause" es el HttpErrorResponse.
  const source = error instanceof Error && error.cause !== undefined ? error.cause : error;
  return source instanceof HttpErrorResponse && source.status === status;
}
