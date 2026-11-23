import type { Task } from './task.model';

export interface TaskPage {
  items: Task[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
