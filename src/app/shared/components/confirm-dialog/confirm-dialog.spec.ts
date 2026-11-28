import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { clickButton, queryOne, textOf } from '../../../../testing/dom';
import { ConfirmDialog } from './confirm-dialog';

// El texto del diálogo se proyecta desde fuera (<ng-content>), así que se prueba dentro de un anfitrión.
@Component({
  imports: [ConfirmDialog],
  template: `
    <app-confirm-dialog [title]="title()" (confirmed)="onConfirmed()" (cancelled)="onCancelled()">
      ¿Seguro que quieres continuar?
    </app-confirm-dialog>
  `,
})
class TestHost {
  readonly title = signal<string | undefined>('Borrar tarea');
  readonly onConfirmed = vi.fn();
  readonly onCancelled = vi.fn();
}

describe('ConfirmDialog', () => {
  let fixture: ComponentFixture<TestHost>;
  let host: TestHost;

  beforeEach(async () => {
    fixture = TestBed.createComponent(TestHost);
    host = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('muestra el título y el texto proyectado', () => {
    expect(textOf(queryOne(fixture, 'h3'))).toBe('Borrar tarea');
    expect(textOf(queryOne(fixture, '.confirm-dialog p'))).toBe('¿Seguro que quieres continuar?');
  });

  it('no muestra el título si no se indica', async () => {
    host.title.set(undefined);
    await fixture.whenStable();

    expect(queryOne(fixture, 'h3')).toBeNull();
  });

  it('muestra los botones Cancelar y Confirmar', () => {
    expect(textOf(queryOne(fixture, '.confirm-dialog-actions button:first-child'))).toBe(
      'Cancelar',
    );
    expect(textOf(queryOne(fixture, '.btn-danger'))).toBe('Confirmar');
  });

  it('Confirmar emite "confirmed" y no "cancelled"', async () => {
    await clickButton(fixture, 'Confirmar');

    expect(host.onConfirmed).toHaveBeenCalledOnce();
    expect(host.onCancelled).not.toHaveBeenCalled();
  });

  it('Cancelar emite "cancelled" y no "confirmed"', async () => {
    await clickButton(fixture, 'Cancelar');

    expect(host.onCancelled).toHaveBeenCalledOnce();
    expect(host.onConfirmed).not.toHaveBeenCalled();
  });
});
