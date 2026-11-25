import type { DashboardStats } from './dashboard-stats.model';
import type { Task } from './task.model';

export interface Dashboard {
  summary: DashboardStats;
  upcoming: Task[];
  priority: Task[];
  recent: Task[];
}
