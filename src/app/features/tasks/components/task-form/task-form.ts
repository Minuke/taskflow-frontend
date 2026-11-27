import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import {
  disabled,
  type FieldTree,
  FormField,
  form,
  maxLength,
  min,
  minLength,
  required,
  submit,
  validate,
} from '@angular/forms/signals';
import { Priority } from '@core/models/priority.enum';
import type { Task } from '@core/models/task.model';
import type { TaskPayload } from '@core/models/task-payload.model';
import { CategoriesStore } from '@core/services/categories-store';
import { TasksStore } from '@core/services/tasks-store';
import { mapSubmitError } from '@core/utils/form-errors.util';
import { describeHttpError } from '@core/utils/http-error.util';
import { mediaUrl } from '@core/utils/media-url.util';
import { todayIsoDate } from '@core/utils/task-date.utils';

const ALLOWED_IMAGE_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_MB = 5;
const MAX_IMAGE_BYTES = MAX_IMAGE_MB * 1024 * 1024;

interface TaskFormModel {
  title: string;
  description: string;
  priority: Priority;
  estimatedHours: number;
  dueDate: string;
  categoryId: string;
}

@Component({
  selector: 'app-task-form',
  imports: [FormField],
  templateUrl: './task-form.html',
  styleUrl: './task-form.scss',
})
export class TaskForm {
  private readonly tasksStore = inject(TasksStore);
  protected readonly categoriesStore = inject(CategoriesStore);

  readonly task = input<Task | null>(null);
  readonly presetCategoryId = input<string | null>(null);
  readonly saved = output<void>();
  readonly cancelled = output<void>();

  protected readonly Priority = Priority;
  protected readonly minDueDate = todayIsoDate();

  protected readonly isCategoryLocked = computed(
    () => !this.task() && this.presetCategoryId() !== null,
  );

  protected readonly model = signal<TaskFormModel>(this.emptyModel());

  protected readonly errorMessage = signal<string | null>(null);
  protected readonly imageError = signal<string | null>(null);

  // La imagen no pasa por Signal Forms: un input de archivo no se vincula con [formField].
  private readonly pendingFile = signal<File | null>(null);
  private readonly pendingPreview = signal<string | null>(null);
  private readonly existingImage = signal<string | null>(null);
  private readonly removeExistingImage = signal(false);

  // Si la tarea se crea pero la imagen falla, se recuerda el id para que el reintento
  // actualice esa tarea en vez de crear otra.
  private readonly createdTaskId = signal<number | null>(null);

  protected readonly isEditing = computed(
    () => this.task() !== null || this.createdTaskId() !== null,
  );

  protected readonly imagePreview = computed(() => {
    const pending = this.pendingPreview();
    if (pending !== null) {
      return pending;
    }
    const existing = this.existingImage();
    return existing === null || this.removeExistingImage() ? null : mediaUrl(existing);
  });

  protected readonly taskForm = form(this.model, (schema) => {
    required(schema.title, { message: 'El título es obligatorio.' });
    minLength(schema.title, 3, { message: 'El título debe tener al menos 3 caracteres.' });
    maxLength(schema.title, 80, { message: 'El título no puede superar los 80 caracteres.' });
    maxLength(schema.description, 500, {
      message: 'La descripción no puede superar los 500 caracteres.',
    });
    required(schema.estimatedHours, { message: 'Las horas estimadas son obligatorias.' });
    min(schema.estimatedHours, 0, { message: 'Las horas estimadas no pueden ser negativas.' });

    disabled(schema.categoryId, {
      when: () => this.isCategoryLocked(),
    });

    validate(schema.dueDate, ({ value }) => {
      const dueDate = value();
      if (!dueDate || dueDate >= todayIsoDate()) {
        return null;
      }
      return { kind: 'pastDueDate', message: 'La fecha límite no puede ser anterior a hoy.' };
    });
  });

  constructor() {
    effect(() => {
      const current = this.task();
      const preset = this.presetCategoryId();

      this.model.set(
        current ? this.modelFromTask(current) : { ...this.emptyModel(), categoryId: preset ?? '' },
      );
      this.existingImage.set(current?.image ?? null);
      this.resetImageState();
    });
  }

  protected onImageSelected(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    inputEl.value = ''; // Permite volver a elegir el mismo archivo.
    if (!file) {
      return;
    }

    this.imageError.set(null);
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      this.imageError.set('Formato no permitido. Usa una imagen JPEG, PNG o WEBP.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      this.imageError.set(`La imagen no puede superar los ${MAX_IMAGE_MB} MB.`);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      this.pendingFile.set(file);
      this.pendingPreview.set(reader.result as string);
      this.removeExistingImage.set(false);
    };
    reader.readAsDataURL(file);
  }

  protected removeImage(): void {
    this.pendingFile.set(null);
    this.pendingPreview.set(null);
    this.imageError.set(null);
    this.removeExistingImage.set(this.existingImage() !== null);
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.errorMessage.set(null);

    await submit(this.taskForm, async () => {
      const payload = this.buildPayload();
      let taskId = this.task()?.id ?? this.createdTaskId();

      try {
        if (taskId === null) {
          const created = await this.tasksStore.create(payload);
          taskId = created.id;
          this.createdTaskId.set(created.id);
        } else {
          await this.tasksStore.update(taskId, payload);
        }
      } catch (error) {
        const mapping = mapSubmitError(
          error,
          this.serverErrorFields(),
          'No se ha podido guardar la tarea. Inténtalo de nuevo más tarde.',
        );
        this.errorMessage.set(mapping.formMessage);
        return mapping.fieldErrors;
      }

      try {
        await this.syncImage(taskId);
      } catch (error) {
        const reason = describeHttpError(error, 'Inténtalo de nuevo.');
        this.errorMessage.set(
          `La tarea se ha guardado, pero la imagen no se ha actualizado. ${reason}`,
        );
        return undefined;
      }

      if (this.task() === null) {
        this.model.set(this.emptyModel());
        this.taskForm().reset();
        this.createdTaskId.set(null);
        this.resetImageState();
      }
      this.saved.emit();
      return undefined;
    });
  }

  private serverErrorFields(): Record<string, FieldTree<unknown>> {
    const fields = {
      title: this.taskForm.title,
      description: this.taskForm.description,
      priority: this.taskForm.priority,
      estimatedHours: this.taskForm.estimatedHours,
      dueDate: this.taskForm.dueDate,
      categoryId: this.taskForm.categoryId,
    };
    return fields;
  }

  private async syncImage(taskId: number): Promise<void> {
    const file = this.pendingFile();
    if (file !== null) {
      await this.tasksStore.uploadImage(taskId, file);
      this.pendingFile.set(null);
    } else if (this.removeExistingImage()) {
      await this.tasksStore.removeImage(taskId);
      this.removeExistingImage.set(false);
    }
  }

  private buildPayload(): TaskPayload {
    const value = this.model();
    const payload: TaskPayload = {
      title: value.title,
      description: value.description.trim() || null,
      priority: value.priority,
      estimatedHours: value.estimatedHours,
      dueDate: value.dueDate || null,
      categoryId: value.categoryId ? Number(value.categoryId) : null,
    };
    return payload;
  }

  private resetImageState(): void {
    this.pendingFile.set(null);
    this.pendingPreview.set(null);
    this.removeExistingImage.set(false);
    this.imageError.set(null);
  }

  private emptyModel(): TaskFormModel {
    const model: TaskFormModel = {
      title: '',
      description: '',
      priority: Priority.Medium,
      estimatedHours: 0,
      dueDate: '',
      categoryId: '',
    };
    return model;
  }

  private modelFromTask(task: Task): TaskFormModel {
    const model: TaskFormModel = {
      title: task.title,
      description: task.description ?? '',
      priority: task.priority,
      estimatedHours: task.estimatedHours,
      dueDate: task.dueDate ?? '',
      categoryId: task.categoryId === null ? '' : String(task.categoryId),
    };
    return model;
  }
}
