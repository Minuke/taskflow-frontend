import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { AuthStore } from '@core/services/auth-store';
import { queryOne, textOf } from '../../../../../testing/dom';
import { RegisterPage } from './register-page';

describe('RegisterPage', () => {
  let fixture: ComponentFixture<RegisterPage>;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [{ provide: AuthStore, useValue: {} }] });
    fixture = TestBed.createComponent(RegisterPage);
    await fixture.whenStable();
  });

  it('muestra el título y el formulario de registro', () => {
    expect(textOf(queryOne(fixture, 'h2'))).toBe('Registrarse');
    expect(queryOne(fixture, 'app-register-form form')).not.toBeNull();
  });
});
