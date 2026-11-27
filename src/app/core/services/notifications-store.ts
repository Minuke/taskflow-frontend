import { Service, signal } from '@angular/core';
import type { ToastMessage, ToastType } from '@core/models/toast-message.model';

const AUTO_DISMISS_MS: Record<ToastType, number> = {
  success: 4000,
  error: 6000,
};

@Service()
export class NotificationsStore {
  private readonly items = signal<ToastMessage[]>([]);
  private nextId = 1;

  readonly toasts = this.items.asReadonly();

  success(message: string): void {
    this.push('success', message);
  }

  error(message: string): void {
    this.push('error', message);
  }

  dismiss(id: number): void {
    this.items.update((list) => list.filter((toast) => toast.id !== id));
  }

  private push(type: ToastType, message: string): void {
    // Un aviso idéntico no se duplica mientras sigue visible.
    if (this.items().some((toast) => toast.type === type && toast.message === message)) {
      return;
    }

    const toast: ToastMessage = { id: this.nextId++, type, message };
    this.items.update((list) => [...list, toast]);
    setTimeout(() => this.dismiss(toast.id), AUTO_DISMISS_MS[type]);
  }
}
