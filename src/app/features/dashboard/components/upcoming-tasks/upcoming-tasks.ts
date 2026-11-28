import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Category } from '@core/models/category.model';
import type { Task } from '@core/models/task.model';
import { CategoryNamePipe } from '@core/pipes/category-name.pipe';
import { FriendlyDatePipe } from '@core/pipes/friendly-date.pipe';
import { PriorityLabelPipe } from '@core/pipes/priority-label.pipe';

@Component({
  selector: 'app-upcoming-tasks',
  imports: [RouterLink, CategoryNamePipe, FriendlyDatePipe, PriorityLabelPipe],
  templateUrl: './upcoming-tasks.html',
  styleUrl: './upcoming-tasks.scss',
})
export class UpcomingTasks {
  readonly tasks = input.required<Task[]>();
  readonly categories = input.required<Category[]>();
}
