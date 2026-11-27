import { Component, input, output } from '@angular/core';
import type { ToastMessage } from '@core/models/toast-message.model';

@Component({
  selector: 'app-toast-container',
  imports: [],
  templateUrl: './toast-container.html',
  styleUrl: './toast-container.scss',
})
export class ToastContainer {
  readonly toasts = input.required<ToastMessage[]>();
  readonly dismissed = output<number>();
}
