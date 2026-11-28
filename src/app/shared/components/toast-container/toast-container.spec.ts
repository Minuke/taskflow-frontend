import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { ToastMessage } from '@core/models/toast-message.model';
import { queryAll, queryOne, textOf } from '../../../../testing/dom';
import { ToastContainer } from './toast-container';

describe('ToastContainer', () => {
  let fixture: ComponentFixture<ToastContainer>;

  async function render(toasts: ToastMessage[]): Promise<void> {
    fixture.componentRef.setInput('toasts', toasts);
    await fixture.whenStable();
  }

  beforeEach(() => {
    fixture = TestBed.createComponent(ToastContainer);
  });

  it('no muestra ningún aviso si la lista está vacía', async () => {
    await render([]);

    expect(queryAll(fixture, '.toast')).toHaveLength(0);
  });

  it('muestra cada aviso con su mensaje y en el orden recibido', async () => {
    await render([
      { id: 1, type: 'success', message: 'Primero.' },
      { id: 2, type: 'error', message: 'Segundo.' },
    ]);

    expect(queryAll(fixture, '.toast__message').map(textOf)).toEqual(['Primero.', 'Segundo.']);
  });

  it('los avisos de éxito llevan la clase "toast--success" y role="status"', async () => {
    await render([{ id: 1, type: 'success', message: 'Guardado.' }]);

    const toast = queryOne(fixture, '.toast');
    expect(toast?.classList.contains('toast--success')).toBe(true);
    expect(toast?.getAttribute('role')).toBe('status');
  });

  it('los avisos de error no llevan "toast--success" y usan role="alert"', async () => {
    await render([{ id: 1, type: 'error', message: 'Falló.' }]);

    const toast = queryOne(fixture, '.toast');
    expect(toast?.classList.contains('toast--success')).toBe(false);
    expect(toast?.getAttribute('role')).toBe('alert');
  });

  it('al pulsar la × emite el id de ese aviso', async () => {
    const dismissed = vi.fn();
    fixture.componentInstance.dismissed.subscribe(dismissed);
    await render([
      { id: 7, type: 'success', message: 'Uno.' },
      { id: 9, type: 'error', message: 'Dos.' },
    ]);

    queryAll<HTMLButtonElement>(fixture, '.toast__close')[1].click();

    expect(dismissed).toHaveBeenCalledOnce();
    expect(dismissed).toHaveBeenCalledWith(9);
  });

  it('el botón de cerrar tiene una etiqueta accesible', async () => {
    await render([{ id: 1, type: 'success', message: 'Guardado.' }]);

    expect(queryOne(fixture, '.toast__close')?.getAttribute('aria-label')).toBe('Cerrar aviso');
  });

  it('actualiza la vista cuando cambia la lista', async () => {
    await render([{ id: 1, type: 'success', message: 'Uno.' }]);

    await render([]);

    expect(queryAll(fixture, '.toast')).toHaveLength(0);
  });
});
