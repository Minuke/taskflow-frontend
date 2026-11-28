import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { AuthStore } from '@core/services/auth-store';
import { queryOne, textOf } from '../../../../../testing/dom';
import { LoginPage } from './login-page';

describe('LoginPage', () => {
  let fixture: ComponentFixture<LoginPage>;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [{ provide: AuthStore, useValue: {} }] });
    fixture = TestBed.createComponent(LoginPage);
    await fixture.whenStable();
  });

  it('muestra el título y el formulario de login', () => {
    expect(textOf(queryOne(fixture, 'h2'))).toBe('Iniciar sesión');
    expect(queryOne(fixture, 'app-login-form form')).not.toBeNull();
  });
});
