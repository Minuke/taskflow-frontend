import type { Priority } from './priority.enum';

export interface TaskPayload {
  title: string;
  description: string | null;
  priority: Priority;
  estimatedHours: number;
  dueDate: string | null;
  categoryId: number | null;
}
