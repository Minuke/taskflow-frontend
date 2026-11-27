import { Service, signal } from '@angular/core';
import type { ToastMessage } from '@core/models/toast-message.model';

const AUTO_DISMISS_MS = 6000;

@Service()
export class NotificationsStore {
  private readonly items = signal<ToastMessage[]>([]);
  private nextId = 1;

  readonly toasts = this.items.asReadonly();

  error(message: string): void {
    // Un aviso idéntico no se duplica mientras sigue visible.
    if (this.items().some((toast) => toast.message === message)) {
      return;
    }

    const toast: ToastMessage = { id: this.nextId++, message };
    this.items.update((list) => [...list, toast]);
    setTimeout(() => this.dismiss(toast.id), AUTO_DISMISS_MS);
  }

  dismiss(id: number): void {
    this.items.update((list) => list.filter((toast) => toast.id !== id));
  }
}
