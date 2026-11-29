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

// Espera a que Angular y las promesas pendientes (por ejemplo, un envío de formulario) terminen.
export async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  await fixture.whenStable();
  await new Promise<void>((resolve) => setTimeout(resolve));
  await fixture.whenStable();
}

function requireElement<T extends Element>(
  fixture: ComponentFixture<unknown>,
  selector: string,
): T {
  const element = queryOne<T>(fixture, selector);
  if (!element) {
    throw new Error(`No existe ningún elemento que coincida con "${selector}".`);
  }
  return element;
}

// Escribe en un campo como lo haría el usuario (evento "input").
export async function typeInto(
  fixture: ComponentFixture<unknown>,
  selector: string,
  value: string,
): Promise<void> {
  const field = requireElement<HTMLInputElement | HTMLTextAreaElement>(fixture, selector);
  field.value = value;
  field.dispatchEvent(new Event('input'));
  await fixture.whenStable();
}

// Sale de un campo (evento "blur"): Signal Forms lo marca como "tocado".
export async function blurField(
  fixture: ComponentFixture<unknown>,
  selector: string,
): Promise<void> {
  requireElement(fixture, selector).dispatchEvent(new Event('blur'));
  await fixture.whenStable();
}

export async function submitForm(
  fixture: ComponentFixture<unknown>,
  selector = 'form',
): Promise<void> {
  requireElement(fixture, selector).dispatchEvent(new Event('submit', { cancelable: true }));
  await settle(fixture);
}

// Mensajes de error de formulario visibles (<p class="form-error">).
export function formErrors(fixture: ComponentFixture<unknown>): string[] {
  return queryAll(fixture, '.form-error').map(textOf);
}

// Elige una opción de un <select> como lo haría el usuario: un navegador real dispara "input" y
// después "change" (Signal Forms escucha el primero; los (change) de plantilla, el segundo).
export async function selectOption(
  fixture: ComponentFixture<unknown>,
  selector: string,
  value: string,
): Promise<void> {
  const select = requireElement<HTMLSelectElement>(fixture, selector);
  select.value = value;
  select.dispatchEvent(new Event('input'));
  select.dispatchEvent(new Event('change'));
  await fixture.whenStable();
}
