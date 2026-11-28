import { HttpErrorResponse } from '@angular/common/http';
import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { RegisterPayload } from '@core/models/register-payload.model';
import type { TokenResponse } from '@core/models/token-response.model';
import { environment } from '@env/environment';
import { AuthApi } from './auth-api';

describe('AuthApi', () => {
  const baseUrl = `${environment.apiUrl}/auth`;
  const token: TokenResponse = { access_token: 'abc', token_type: 'bearer' };

  let api: AuthApi;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    api = TestBed.inject(AuthApi);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('register envía los datos por POST a /auth/register', async () => {
    const payload: RegisterPayload = {
      name: 'Ana',
      email: 'ana@example.com',
      password: 'Abcdefg1!',
      confirmPassword: 'Abcdefg1!',
    };

    const result = api.register(payload);
    const req = httpMock.expectOne(`${baseUrl}/register`);
    req.flush(token);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    await expect(result).resolves.toEqual(token);
  });

  it('login envía un formulario OAuth2 donde "username" lleva el email', async () => {
    const result = api.login('ana@example.com', 'Abcdefg1!');
    const req = httpMock.expectOne(`${baseUrl}/login`);
    req.flush(token);

    expect(req.request.method).toBe('POST');
    expect(req.request.headers.get('Content-Type')).toBe('application/x-www-form-urlencoded');
    expect(req.request.body).toBe('username=ana%40example.com&password=Abcdefg1%21');
    await expect(result).resolves.toEqual(token);
  });

  it('login codifica el "+" y el "&" para que lleguen intactos al servidor', async () => {
    const result = api.login('ana+tag@example.com', 'a&b+c');
    const req = httpMock.expectOne(`${baseUrl}/login`);
    req.flush(token);

    expect(req.request.body).toBe('username=ana%2Btag%40example.com&password=a%26b%2Bc');
    await result;
  });

  it('refresh hace POST sin cuerpo (el token viaja en la cookie)', async () => {
    const result = api.refresh();
    const req = httpMock.expectOne(`${baseUrl}/refresh`);
    req.flush(token);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toBeNull();
    await expect(result).resolves.toEqual(token);
  });

  it('logout hace POST sin cuerpo a /auth/logout', async () => {
    const result = api.logout();
    const req = httpMock.expectOne(`${baseUrl}/logout`);
    req.flush(null);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toBeNull();
    await expect(result).resolves.toBeNull();
  });

  it('rechaza la promesa con el HttpErrorResponse cuando el servidor responde con error', async () => {
    const result = api.login('ana@example.com', 'mala');
    httpMock
      .expectOne(`${baseUrl}/login`)
      .flush({ detail: 'Credenciales incorrectas.' }, { status: 401, statusText: 'Unauthorized' });

    await expect(result).rejects.toBeInstanceOf(HttpErrorResponse);
    await expect(result).rejects.toMatchObject({ status: 401 });
  });
});
