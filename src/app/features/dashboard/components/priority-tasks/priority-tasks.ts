import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Category } from '@core/models/category.model';
import type { Task } from '@core/models/task.model';
import { CategoryNamePipe } from '@core/pipes/category-name-pipe';
import { PriorityLabelPipe } from '@core/pipes/priority-label.pipe';

@Component({
  selector: 'app-priority-tasks',
  imports: [RouterLink, CategoryNamePipe, PriorityLabelPipe],
  templateUrl: './priority-tasks.html',
  styleUrl: './priority-tasks.scss',
})
export class PriorityTasks {
  readonly tasks = input.required<Task[]>();
  readonly categories = input.required<Category[]>();
}
