import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NotificationsStore } from '@core/services/notifications-store';
import { Navigation } from '@shared/components/navigation/navigation';
import { ToastContainer } from '@shared/components/toast-container/toast-container';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Navigation, ToastContainer],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly notifications = inject(NotificationsStore);
}
