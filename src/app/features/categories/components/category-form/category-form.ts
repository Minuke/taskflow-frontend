import { Component, effect, inject, input, output, signal } from '@angular/core';
import { FormField, form, maxLength, minLength, required, submit } from '@angular/forms/signals';
import type { Category } from '@core/models/category.model';
import type { CategoryPayload } from '@core/models/category-payload.model';
import { CategoriesStore } from '@core/services/categories-store';
import { mapSubmitError } from '@core/utils/form-errors.util';

interface CategoryFormModel {
  name: string;
  description: string;
}

@Component({
  selector: 'app-category-form',
  imports: [FormField],
  templateUrl: './category-form.html',
  styleUrl: './category-form.scss',
})
export class CategoryForm {
  private readonly categoriesStore = inject(CategoriesStore);

  readonly category = input<Category | null>(null);
  readonly saved = output<void>();
  readonly cancelled = output<void>();

  protected readonly errorMessage = signal<string | null>(null);
  protected readonly model = signal<CategoryFormModel>({ name: '', description: '' });

  protected readonly categoryForm = form(this.model, (schema) => {
    required(schema.name, { message: 'El nombre es obligatorio.' });
    minLength(schema.name, 2, { message: 'El nombre debe tener al menos 2 caracteres.' });
    maxLength(schema.name, 40, { message: 'El nombre no puede superar los 40 caracteres.' });
    maxLength(schema.description, 200, {
      message: 'La descripción no puede superar los 200 caracteres.',
    });
  });

  constructor() {
    // Sincroniza el modelo cuando cambia el input `category` (entrar/salir de modo edición).
    effect(() => {
      const current = this.category();
      this.model.set({
        name: current?.name ?? '',
        description: current?.description ?? '',
      });
    });
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.errorMessage.set(null);

    await submit(this.categoryForm, async () => {
      const { name, description } = this.model();
      const payload: CategoryPayload = { name, description: description.trim() || null };
      const existing = this.category();

      try {
        if (existing) {
          await this.categoriesStore.update(existing.id, payload);
        } else {
          await this.categoriesStore.create(payload);
          this.model.set({ name: '', description: '' });
          this.categoryForm().reset();
        }
      } catch (error) {
        const mapping = mapSubmitError(
          error,
          { name: this.categoryForm.name, description: this.categoryForm.description },
          'No se ha podido guardar la categoría. Inténtalo de nuevo más tarde.',
        );
        this.errorMessage.set(mapping.formMessage);
        return mapping.fieldErrors;
      }

      this.saved.emit();
      return undefined;
    });
  }
}
