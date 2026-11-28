import { HttpErrorResponse } from '@angular/common/http';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthStore } from '@core/services/auth-store';
import {
  blurField,
  formErrors,
  queryOne,
  settle,
  submitForm,
  textOf,
  typeInto,
} from '../../../../../testing/dom';
import { LoginForm } from './login-form';

describe('LoginForm', () => {
  const authStore = { login: vi.fn<AuthStore['login']>() };

  let fixture: ComponentFixture<LoginForm>;
  let router: Router;

  const submitButton = () => queryOne<HTMLButtonElement>(fixture, 'button[type="submit"]');

  async function fillValidForm(): Promise<void> {
    await typeInto(fixture, '#email', 'ana@example.com');
    await typeInto(fixture, '#password', 'Abcdefg1!');
  }

  beforeEach(async () => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({ providers: [{ provide: AuthStore, useValue: authStore }] });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(LoginForm);
    await fixture.whenStable();
  });

  describe('vista inicial', () => {
    it('muestra los campos de email y contraseña', () => {
      expect(queryOne<HTMLInputElement>(fixture, '#email')?.type).toBe('email');
      expect(queryOne<HTMLInputElement>(fixture, '#password')?.type).toBe('password');
    });

    it('no muestra errores hasta que el usuario interactúa', () => {
      expect(formErrors(fixture)).toEqual([]);
    });

    it('tiene el botón de entrar desactivado mientras el formulario no es válido', () => {
      expect(submitButton()?.disabled).toBe(true);
    });

    it('enlaza al registro', () => {
      expect(queryOne(fixture, '.auth-form-footer a')?.getAttribute('href')).toBe('/register');
    });
  });

  describe('validación', () => {
    it('exige el email al salir del campo vacío', async () => {
      await blurField(fixture, '#email');

      expect(formErrors(fixture)).toEqual(['El email es obligatorio.']);
    });

    it('rechaza un email con formato incorrecto', async () => {
      await typeInto(fixture, '#email', 'esto-no-es-un-email');
      await blurField(fixture, '#email');

      expect(formErrors(fixture)).toEqual(['Introduce un email válido.']);
    });

    it('exige la contraseña al salir del campo vacío', async () => {
      await blurField(fixture, '#password');

      expect(formErrors(fixture)).toEqual(['La contraseña es obligatoria.']);
    });

    it('activa el botón cuando el formulario es válido', async () => {
      await fillValidForm();

      expect(submitButton()?.disabled).toBe(false);
    });
  });

  describe('envío', () => {
    it('con datos válidos inicia sesión y va al dashboard', async () => {
      authStore.login.mockResolvedValue();
      await fillValidForm();

      await submitForm(fixture);

      expect(authStore.login).toHaveBeenCalledWith('ana@example.com', 'Abcdefg1!');
      expect(router.navigate).toHaveBeenCalledWith(['/dashboard']);
    });

    it('con datos no válidos no llama al servidor y muestra los errores', async () => {
      await submitForm(fixture);

      expect(authStore.login).not.toHaveBeenCalled();
      expect(formErrors(fixture)).toEqual([
        'El email es obligatorio.',
        'La contraseña es obligatoria.',
      ]);
    });

    it('muestra el mensaje del servidor si las credenciales son incorrectas y no navega', async () => {
      authStore.login.mockRejectedValue(
        new HttpErrorResponse({ status: 401, error: { detail: 'Credenciales incorrectas.' } }),
      );
      await fillValidForm();

      await submitForm(fixture);

      expect(formErrors(fixture)).toEqual(['Credenciales incorrectas.']);
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('muestra un texto por defecto si el error no es del servidor', async () => {
      authStore.login.mockRejectedValue(new Error('raro'));
      await fillValidForm();

      await submitForm(fixture);

      expect(formErrors(fixture)).toEqual([
        'No se ha podido iniciar sesión. Inténtalo de nuevo más tarde.',
      ]);
    });

    it('avisa de que no hay conexión si el servidor no responde', async () => {
      authStore.login.mockRejectedValue(new HttpErrorResponse({ status: 0 }));
      await fillValidForm();

      await submitForm(fixture);

      expect(textOf(queryOne(fixture, '.form-error'))).toContain('No se ha podido conectar');
    });

    it('borra el error anterior al reintentar', async () => {
      authStore.login.mockRejectedValueOnce(
        new HttpErrorResponse({ status: 401, error: { detail: 'Credenciales incorrectas.' } }),
      );
      await fillValidForm();
      await submitForm(fixture);

      authStore.login.mockResolvedValueOnce();
      await submitForm(fixture);

      expect(formErrors(fixture)).toEqual([]);
    });

    it('desactiva el botón mientras se envía', async () => {
      let finish: () => void = () => undefined;
      authStore.login.mockReturnValue(
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
      );
      await fillValidForm();

      const sending = submitForm(fixture);
      await fixture.whenStable();
      expect(submitButton()?.disabled).toBe(true);

      finish();
      await sending;
      await settle(fixture);
    });
  });
});
