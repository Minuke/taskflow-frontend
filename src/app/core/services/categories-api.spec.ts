import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { CategoryPayload } from '@core/models/category-payload.model';
import { environment } from '@env/environment';
import { buildCategory } from '../../../testing/factories';
import { CategoriesApi } from './categories-api';

describe('CategoriesApi', () => {
  const baseUrl = `${environment.apiUrl}/categories`;
  const payload: CategoryPayload = { name: 'Casa', description: 'Tareas del hogar' };

  let api: CategoriesApi;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    api = TestBed.inject(CategoriesApi);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('create envía los datos por POST a /categories', async () => {
    const created = buildCategory({ id: 5, name: 'Casa' });

    const result = api.create(payload);
    const req = httpMock.expectOne(baseUrl);
    req.flush(created);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    await expect(result).resolves.toEqual(created);
  });

  it('update envía los datos por PUT a /categories/{id}', async () => {
    const updated = buildCategory({ id: 5, name: 'Casa' });

    const result = api.update(5, payload);
    const req = httpMock.expectOne(`${baseUrl}/5`);
    req.flush(updated);

    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(payload);
    await expect(result).resolves.toEqual(updated);
  });

  it('delete hace DELETE a /categories/{id}', async () => {
    const result = api.delete(5);
    const req = httpMock.expectOne(`${baseUrl}/5`);
    req.flush(null);

    expect(req.request.method).toBe('DELETE');
    await expect(result).resolves.toBeNull();
  });

  it('rechaza la promesa si el servidor responde con error', async () => {
    const result = api.delete(99);
    httpMock
      .expectOne(`${baseUrl}/99`)
      .flush({ detail: 'Categoría no encontrada.' }, { status: 404, statusText: 'Not Found' });

    await expect(result).rejects.toMatchObject({ status: 404 });
  });
});
