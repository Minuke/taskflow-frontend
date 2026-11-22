import { HttpErrorResponse } from '@angular/common/http';

export function hasHttpStatus(error: unknown, status: number): boolean {
  return error instanceof HttpErrorResponse && error.status === status;
}
