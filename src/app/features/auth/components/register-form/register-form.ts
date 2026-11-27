import { Component, inject, signal } from '@angular/core';
import {
  email as emailValidator,
  FormField,
  form,
  minLength,
  required,
  submit,
  validate,
} from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { AuthStore } from '@core/services/auth-store';
import {
  type FieldServerError,
  mapSubmitError,
  toFieldServerError,
} from '@core/utils/form-errors.util';
import { describeHttpError, hasHttpStatus } from '@core/utils/http-error.util';

interface RegisterFormModel {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

@Component({
  selector: 'app-register-form',
  imports: [FormField, RouterLink],
  templateUrl: './register-form.html',
  styleUrl: './register-form.scss',
})
export class RegisterForm {
  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);

  protected readonly errorMessage = signal<string | null>(null);

  protected readonly model = signal<RegisterFormModel>({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  protected readonly registerForm = form(this.model, (schema) => {
    required(schema.name, { message: 'El nombre es obligatorio.' });
    minLength(schema.name, 2, { message: 'El nombre debe tener al menos 2 caracteres.' });

    required(schema.email, { message: 'El email es obligatorio.' });
    emailValidator(schema.email, { message: 'Introduce un email válido.' });

    required(schema.password, { message: 'La contraseña es obligatoria.' });
    minLength(schema.password, 8, { message: 'La contraseña debe tener al menos 8 caracteres.' });

    required(schema.confirmPassword, { message: 'Confirma la contraseña.' });
    validate(schema.confirmPassword, ({ value, valueOf: passwordValueOf, stateOf }) => {
      if (!stateOf(schema.password).touched()) {
        return null;
      }

      if (value() !== passwordValueOf(schema.password)) {
        return { kind: 'passwordMismatch', message: 'Las contraseñas no coinciden.' };
      }

      return null;
    });
  });

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.errorMessage.set(null);

    await submit(this.registerForm, async () => {
      const { name, email, password, confirmPassword } = this.model();

      try {
        await this.authStore.register({ name, email, password, confirmPassword });
      } catch (error) {
        return this.toSubmitErrors(error);
      }

      await this.router.navigate(['/dashboard']);
      return undefined;
    });
  }

  private toSubmitErrors(error: unknown): FieldServerError[] {
    if (hasHttpStatus(error, 409)) {
      const message = describeHttpError(error, 'Ese email ya está registrado.');
      return [toFieldServerError(this.registerForm.email, message)];
    }

    const mapping = mapSubmitError(
      error,
      {
        name: this.registerForm.name,
        email: this.registerForm.email,
        password: this.registerForm.password,
        confirmPassword: this.registerForm.confirmPassword,
      },
      'No se ha podido crear la cuenta. Inténtalo de nuevo más tarde.',
    );
    this.errorMessage.set(mapping.formMessage);
    return mapping.fieldErrors;
  }
}
