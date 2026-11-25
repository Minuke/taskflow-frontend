import { httpResource } from '@angular/common/http';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Dashboard } from '@core/models/dashboard.model';
import { CategoriesStore } from '@core/services/categories-store';
import { environment } from '@env/environment';
import { DashboardEmptyState } from '@features/dashboard/components/dashboard-empty-state/dashboard-empty-state';
import { DashboardSummary } from '@features/dashboard/components/dashboard-summary/dashboard-summary';
import { PriorityTasks } from '@features/dashboard/components/priority-tasks/priority-tasks';
import { RecentTasks } from '@features/dashboard/components/recent-tasks/recent-tasks';
import { UpcomingTasks } from '@features/dashboard/components/upcoming-tasks/upcoming-tasks';
import { SkeletonList } from '@shared/components/skeleton-list/skeleton-list';

@Component({
  selector: 'app-dashboard-overview',
  imports: [
    RouterLink,
    DashboardSummary,
    UpcomingTasks,
    PriorityTasks,
    RecentTasks,
    DashboardEmptyState,
    SkeletonList,
  ],
  templateUrl: './dashboard-overview.html',
  styleUrl: './dashboard-overview.scss',
})
export class DashboardOverview {
  protected readonly categoriesStore = inject(CategoriesStore);

  protected readonly dashboardResource = httpResource<Dashboard>(
    () => `${environment.apiUrl}/dashboard`,
  );

  protected readonly dashboard = computed(() =>
    this.dashboardResource.hasValue() ? this.dashboardResource.value() : null,
  );

  protected readonly hasUpcoming = computed(() => (this.dashboard()?.upcoming.length ?? 0) > 0);
  protected readonly hasPriority = computed(() => (this.dashboard()?.priority.length ?? 0) > 0);

  protected readonly visibleColumnsCount = computed(() => {
    let count = 1; // "Tareas recientes" siempre está presente cuando el usuario tiene tareas.
    if (this.hasUpcoming()) {
      count++;
    }
    if (this.hasPriority()) {
      count++;
    }
    return count;
  });

  protected onRetry(): void {
    this.dashboardResource.reload();
  }
}
