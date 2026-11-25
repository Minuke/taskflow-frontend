import { Component, input } from '@angular/core';
import type { DashboardStats } from '@core/models/dashboard-stats.model';

@Component({
  selector: 'app-dashboard-summary',
  imports: [],
  templateUrl: './dashboard-summary.html',
  styleUrl: './dashboard-summary.scss',
})
export class DashboardSummary {
  readonly stats = input.required<DashboardStats>();
}
