import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { findButton, queryOne, textOf } from '../../../../testing/dom';
import { Pagination } from './pagination';

describe('Pagination', () => {
  let fixture: ComponentFixture<Pagination>;

  async function render(totalItems: number, currentPage: number, pageSize = 10): Promise<void> {
    fixture.componentRef.setInput('totalItems', totalItems);
    fixture.componentRef.setInput('pageSize', pageSize);
    fixture.componentRef.setInput('currentPage', currentPage);
    await fixture.whenStable();
  }

  const info = () => textOf(queryOne(fixture, '.pagination-info'));
  const current = () => textOf(queryOne(fixture, '.pagination-current'));
  const previous = () => findButton(fixture, 'Anterior');
  const next = () => findButton(fixture, 'Siguiente');

  beforeEach(() => {
    fixture = TestBed.createComponent(Pagination);
  });

  it('en la primera página muestra el rango 1–10 y desactiva "Anterior"', async () => {
    await render(25, 1);

    expect(info()).toBe('Mostrando 1–10 de 25');
    expect(current()).toBe('Página 1 de 3');
    expect(previous()?.disabled).toBe(true);
    expect(next()?.disabled).toBe(false);
  });

  it('en una página intermedia permite avanzar y retroceder', async () => {
    await render(25, 2);

    expect(info()).toBe('Mostrando 11–20 de 25');
    expect(previous()?.disabled).toBe(false);
    expect(next()?.disabled).toBe(false);
  });

  it('en la última página recorta el rango al total y desactiva "Siguiente"', async () => {
    await render(25, 3);

    expect(info()).toBe('Mostrando 21–25 de 25');
    expect(current()).toBe('Página 3 de 3');
    expect(previous()?.disabled).toBe(false);
    expect(next()?.disabled).toBe(true);
  });

  it('sin elementos muestra 0–0 de 0, una sola página y ambos botones desactivados', async () => {
    await render(0, 1);

    expect(info()).toBe('Mostrando 0–0 de 0');
    expect(current()).toBe('Página 1 de 1');
    expect(previous()?.disabled).toBe(true);
    expect(next()?.disabled).toBe(true);
  });

  it.each([
    [10, 1],
    [11, 2],
    [20, 2],
    [21, 3],
  ])('con %i elementos y 10 por página hay %i página(s)', async (totalItems, pages) => {
    await render(totalItems, 1);

    expect(current()).toBe(`Página 1 de ${pages}`);
  });

  it('respeta el tamaño de página indicado', async () => {
    await render(25, 2, 5);

    expect(info()).toBe('Mostrando 6–10 de 25');
    expect(current()).toBe('Página 2 de 5');
  });

  it('"Siguiente" emite la página siguiente', async () => {
    const pageChanged = vi.fn();
    fixture.componentInstance.pageChanged.subscribe(pageChanged);
    await render(25, 2);

    next()?.click();

    expect(pageChanged).toHaveBeenCalledOnce();
    expect(pageChanged).toHaveBeenCalledWith(3);
  });

  it('"Anterior" emite la página anterior', async () => {
    const pageChanged = vi.fn();
    fixture.componentInstance.pageChanged.subscribe(pageChanged);
    await render(25, 2);

    previous()?.click();

    expect(pageChanged).toHaveBeenCalledOnce();
    expect(pageChanged).toHaveBeenCalledWith(1);
  });

  it('no emite nada al pulsar un botón desactivado', async () => {
    const pageChanged = vi.fn();
    fixture.componentInstance.pageChanged.subscribe(pageChanged);
    await render(25, 1);

    previous()?.click();

    expect(pageChanged).not.toHaveBeenCalled();
  });

  it('nunca emite una página que no existe', async () => {
    const pageChanged = vi.fn();
    fixture.componentInstance.pageChanged.subscribe(pageChanged);
    // Caso real: se borra el último elemento de la última página y la actual queda fuera de rango.
    await render(20, 5);

    previous()?.click();

    expect(pageChanged).not.toHaveBeenCalled();
  });

  it('se actualiza cuando cambia la página recibida', async () => {
    await render(25, 1);

    await render(25, 3);

    expect(current()).toBe('Página 3 de 3');
  });
});
