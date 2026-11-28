import { TestBed } from '@angular/core/testing';
import { NotificationsStore } from './notifications-store';

describe('NotificationsStore', () => {
  let store: NotificationsStore;

  beforeEach(() => {
    vi.useFakeTimers();
    store = TestBed.inject(NotificationsStore);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('empieza sin avisos', () => {
    expect(store.toasts()).toEqual([]);
  });

  it('success añade un aviso de tipo "success"', () => {
    store.success('Guardado.');

    expect(store.toasts()).toEqual([{ id: 1, type: 'success', message: 'Guardado.' }]);
  });

  it('error añade un aviso de tipo "error"', () => {
    store.error('Falló.');

    expect(store.toasts()).toEqual([{ id: 1, type: 'error', message: 'Falló.' }]);
  });

  it('asigna ids distintos y conserva el orden de llegada', () => {
    store.success('Uno.');
    store.error('Dos.');

    expect(store.toasts().map((toast) => [toast.id, toast.message])).toEqual([
      [1, 'Uno.'],
      [2, 'Dos.'],
    ]);
  });

  it('no duplica un aviso idéntico mientras sigue visible', () => {
    store.success('Guardado.');
    store.success('Guardado.');

    expect(store.toasts()).toHaveLength(1);
  });

  it('permite el mismo texto si el tipo es distinto', () => {
    store.success('Atención.');
    store.error('Atención.');

    expect(store.toasts()).toHaveLength(2);
  });

  it('dismiss elimina solo el aviso indicado', () => {
    store.success('Uno.');
    store.success('Dos.');

    store.dismiss(1);

    expect(store.toasts().map((toast) => toast.message)).toEqual(['Dos.']);
  });

  it('dismiss de un id inexistente no cambia nada', () => {
    store.success('Uno.');

    store.dismiss(99);

    expect(store.toasts()).toHaveLength(1);
  });

  it('los avisos de éxito se cierran solos a los 4 segundos', () => {
    store.success('Guardado.');

    vi.advanceTimersByTime(3999);
    expect(store.toasts()).toHaveLength(1);

    vi.advanceTimersByTime(1);
    expect(store.toasts()).toEqual([]);
  });

  it('los avisos de error se cierran solos a los 6 segundos', () => {
    store.error('Falló.');

    vi.advanceTimersByTime(5999);
    expect(store.toasts()).toHaveLength(1);

    vi.advanceTimersByTime(1);
    expect(store.toasts()).toEqual([]);
  });

  it('tras cerrarse un aviso, el mismo texto puede volver a mostrarse', () => {
    store.success('Guardado.');
    vi.advanceTimersByTime(4000);

    store.success('Guardado.');

    expect(store.toasts()).toHaveLength(1);
  });
});
