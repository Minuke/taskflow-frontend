import type { ComponentFixture } from '@angular/core/testing';

// Ayudantes para consultar y manipular el DOM renderizado de un componente en los tests.

export function queryOne<T extends Element = HTMLElement>(
  fixture: ComponentFixture<unknown>,
  selector: string,
): T | null {
  return (fixture.nativeElement as HTMLElement).querySelector<T>(selector);
}

export function queryAll<T extends Element = HTMLElement>(
  fixture: ComponentFixture<unknown>,
  selector: string,
): T[] {
  return Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<T>(selector));
}

// Texto visible de un elemento, sin saltos de línea ni espacios repetidos.
export function textOf(element: Element | null): string {
  return (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

export function findButton(
  fixture: ComponentFixture<unknown>,
  label: string,
): HTMLButtonElement | null {
  return queryAll<HTMLButtonElement>(fixture, 'button').find((b) => textOf(b) === label) ?? null;
}

// Pulsa un botón por su texto y espera a que Angular termine de actualizar la vista.
export async function clickButton(
  fixture: ComponentFixture<unknown>,
  label: string,
): Promise<void> {
  const button = findButton(fixture, label);
  if (!button) {
    throw new Error(`No existe ningún botón con el texto "${label}".`);
  }
  button.click();
  await fixture.whenStable();
}
