import { HttpErrorResponse } from '@angular/common/http';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthStore } from '@core/services/auth-store';
import {
  blurField,
  formErrors,
  queryAll,
  queryOne,
  submitForm,
  textOf,
  typeInto,
} from '../../../../../testing/dom';
import { RegisterForm } from './register-form';

describe('RegisterForm', () => {
  const authStore = { register: vi.fn<AuthStore['register']>() };

  let fixture: ComponentFixture<RegisterForm>;
  let router: Router;

  const submitButton = () => queryOne<HTMLButtonElement>(fixture, 'button[type="submit"]');

  // Mensajes de error que aparecen dentro del grupo de un campo concreto.
  const errorsOf = (fieldId: string) =>
    queryAll(fixture, `.form-group:has(#${fieldId}) .form-error`).map(textOf);

  async function fillValidForm(): Promise<void> {
    await typeInto(fixture, '#name', 'Ana');
    await typeInto(fixture, '#email', 'ana@example.com');
    await typeInto(fixture, '#password', 'Abcdefg1!');
    await typeInto(fixture, '#confirmPassword', 'Abcdefg1!');
  }

  beforeEach(async () => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({ providers: [{ provide: AuthStore, useValue: authStore }] });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(RegisterForm);
    await fixture.whenStable();
  });

  describe('vista inicial', () => {
    it('muestra los cuatro campos', () => {
      expect(queryAll(fixture, 'input').map((input) => input.id)).toEqual([
        'name',
        'email',
        'password',
        'confirmPassword',
      ]);
    });

    it('no muestra errores y tiene el botón desactivado', () => {
      expect(formErrors(fixture)).toEqual([]);
      expect(submitButton()?.disabled).toBe(true);
    });

    it('enlaza al login', () => {
      expect(queryOne(fixture, '.auth-form-footer a')?.getAttribute('href')).toBe('/login');
    });
  });

  describe('validación', () => {
    it.each([
      ['name', 'El nombre es obligatorio.'],
      ['email', 'El email es obligatorio.'],
      ['password', 'La contraseña es obligatoria.'],
      ['confirmPassword', 'Confirma la contraseña.'],
    ])('exige el campo "%s" al salir de él vacío', async (fieldId, message) => {
      await blurField(fixture, `#${fieldId}`);

      expect(errorsOf(fieldId)).toEqual([message]);
    });

    it('el nombre debe tener al menos 2 caracteres', async () => {
      await typeInto(fixture, '#name', 'A');
      await blurField(fixture, '#name');

      expect(errorsOf('name')).toEqual(['El nombre debe tener al menos 2 caracteres.']);
    });

    it('rechaza un email con formato incorrecto', async () => {
      await typeInto(fixture, '#email', 'no-es-un-email');
      await blurField(fixture, '#email');

      expect(errorsOf('email')).toEqual(['Introduce un email válido.']);
    });

    it('la contraseña debe tener al menos 8 caracteres', async () => {
      await typeInto(fixture, '#password', 'Ab1!');
      await blurField(fixture, '#password');

      expect(errorsOf('password')).toEqual(['La contraseña debe tener al menos 8 caracteres.']);
    });

    it('avisa si la confirmación no coincide con la contraseña', async () => {
      await typeInto(fixture, '#password', 'Abcdefg1!');
      await blurField(fixture, '#password');
      await typeInto(fixture, '#confirmPassword', 'Otra-clave-1!');
      await blurField(fixture, '#confirmPassword');

      expect(errorsOf('confirmPassword')).toEqual(['Las contraseñas no coinciden.']);
    });

    it('no compara las contraseñas hasta que se ha tocado el campo contraseña', async () => {
      await typeInto(fixture, '#confirmPassword', 'algo');
      await blurField(fixture, '#confirmPassword');

      expect(errorsOf('confirmPassword')).toEqual([]);
    });

    it('el aviso de contraseñas distintas desaparece al corregirlas', async () => {
      await typeInto(fixture, '#password', 'Abcdefg1!');
      await blurField(fixture, '#password');
      await typeInto(fixture, '#confirmPassword', 'Otra-clave-1!');
      await blurField(fixture, '#confirmPassword');

      await typeInto(fixture, '#confirmPassword', 'Abcdefg1!');

      expect(errorsOf('confirmPassword')).toEqual([]);
    });

    it('activa el botón cuando todo es válido', async () => {
      await fillValidForm();
      await blurField(fixture, '#password');

      expect(submitButton()?.disabled).toBe(false);
    });
  });

  describe('envío', () => {
    it('con datos válidos crea la cuenta y va al dashboard', async () => {
      authStore.register.mockResolvedValue();
      await fillValidForm();
      await blurField(fixture, '#password');

      await submitForm(fixture);

      expect(authStore.register).toHaveBeenCalledWith({
        name: 'Ana',
        email: 'ana@example.com',
        password: 'Abcdefg1!',
        confirmPassword: 'Abcdefg1!',
      });
      expect(router.navigate).toHaveBeenCalledWith(['/dashboard']);
    });

    it('con datos no válidos no llama al servidor y muestra los errores de todos los campos', async () => {
      await submitForm(fixture);

      expect(authStore.register).not.toHaveBeenCalled();
      expect(formErrors(fixture)).toEqual([
        'El nombre es obligatorio.',
        'El email es obligatorio.',
        'La contraseña es obligatoria.',
        'Confirma la contraseña.',
      ]);
    });

    it('un 409 se muestra bajo el campo email con el mensaje del servidor', async () => {
      authStore.register.mockRejectedValue(
        new HttpErrorResponse({ status: 409, error: { detail: 'Este email ya está en uso.' } }),
      );
      await fillValidForm();
      await blurField(fixture, '#password');

      await submitForm(fixture);

      expect(errorsOf('email')).toEqual(['Este email ya está en uso.']);
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('un 422 coloca cada mensaje bajo su campo', async () => {
      authStore.register.mockRejectedValue(
        new HttpErrorResponse({
          status: 422,
          error: {
            detail: 'Los datos enviados no son válidos.',
            errors: [
              { field: 'name', message: 'El nombre no es válido.' },
              { field: 'password', message: 'La contraseña es demasiado débil.' },
            ],
          },
        }),
      );
      await fillValidForm();
      await blurField(fixture, '#password');

      await submitForm(fixture);

      expect(errorsOf('name')).toEqual(['El nombre no es válido.']);
      expect(errorsOf('password')).toEqual(['La contraseña es demasiado débil.']);
      expect(errorsOf('email')).toEqual([]);
    });

    it('un error de un campo que no existe en el formulario se muestra como mensaje general', async () => {
      authStore.register.mockRejectedValue(
        new HttpErrorResponse({
          status: 422,
          error: {
            detail: 'Los datos enviados no son válidos.',
            errors: [{ field: 'otro', message: 'Dato no permitido.' }],
          },
        }),
      );
      await fillValidForm();
      await blurField(fixture, '#password');

      await submitForm(fixture);

      expect(formErrors(fixture)).toEqual(['Dato no permitido.']);
    });

    it('cualquier otro error muestra el texto por defecto', async () => {
      authStore.register.mockRejectedValue(new Error('raro'));
      await fillValidForm();
      await blurField(fixture, '#password');

      await submitForm(fixture);

      expect(formErrors(fixture)).toEqual([
        'No se ha podido crear la cuenta. Inténtalo de nuevo más tarde.',
      ]);
      expect(router.navigate).not.toHaveBeenCalled();
    });
  });
});
