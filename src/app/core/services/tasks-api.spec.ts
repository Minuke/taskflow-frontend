import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Priority } from '@core/models/priority.enum';
import type { TaskPayload } from '@core/models/task-payload.model';
import { environment } from '@env/environment';
import { buildTask } from '../../../testing/factories';
import { TasksApi } from './tasks-api';

describe('TasksApi', () => {
  const baseUrl = `${environment.apiUrl}/tasks`;
  const payload: TaskPayload = {
    title: 'Preparar informe',
    description: null,
    priority: Priority.High,
    estimatedHours: 2.5,
    dueDate: '2026-12-01',
    categoryId: 3,
  };

  let api: TasksApi;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    api = TestBed.inject(TasksApi);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('create envía los datos por POST a /tasks', async () => {
    const created = buildTask({ id: 7 });

    const result = api.create(payload);
    const req = httpMock.expectOne(baseUrl);
    req.flush(created);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    await expect(result).resolves.toEqual(created);
  });

  it('update envía los datos por PUT a /tasks/{id}', async () => {
    const updated = buildTask({ id: 7, title: 'Nuevo título' });

    const result = api.update(7, payload);
    const req = httpMock.expectOne(`${baseUrl}/7`);
    req.flush(updated);

    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(payload);
    await expect(result).resolves.toEqual(updated);
  });

  it('complete hace PATCH sin cuerpo a /tasks/{id}/complete', async () => {
    const completed = buildTask({ id: 7, completed: true });

    const result = api.complete(7);
    const req = httpMock.expectOne(`${baseUrl}/7/complete`);
    req.flush(completed);

    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toBeNull();
    await expect(result).resolves.toEqual(completed);
  });

  it('delete hace DELETE a /tasks/{id}', async () => {
    const result = api.delete(7);
    const req = httpMock.expectOne(`${baseUrl}/7`);
    req.flush(null);

    expect(req.request.method).toBe('DELETE');
    await expect(result).resolves.toBeNull();
  });

  it('uploadImage envía el archivo como multipart en el campo "file"', async () => {
    const file = new File(['contenido'], 'foto.png', { type: 'image/png' });
    const withImage = buildTask({ id: 7, image: '/media/tasks/7.png' });

    const result = api.uploadImage(7, file);
    const req = httpMock.expectOne(`${baseUrl}/7/image`);
    req.flush(withImage);

    const body = req.request.body;
    expect(req.request.method).toBe('POST');
    expect(body).toBeInstanceOf(FormData);
    expect((body as FormData).get('file')).toBeInstanceOf(File);
    expect(((body as FormData).get('file') as File).name).toBe('foto.png');
    await expect(result).resolves.toEqual(withImage);
  });

  it('deleteImage hace DELETE a /tasks/{id}/image', async () => {
    const withoutImage = buildTask({ id: 7, image: null });

    const result = api.deleteImage(7);
    const req = httpMock.expectOne(`${baseUrl}/7/image`);
    req.flush(withoutImage);

    expect(req.request.method).toBe('DELETE');
    await expect(result).resolves.toEqual(withoutImage);
  });

  it('rechaza la promesa si el servidor responde con error', async () => {
    const result = api.complete(99);
    httpMock
      .expectOne(`${baseUrl}/99/complete`)
      .flush({ detail: 'Tarea no encontrada.' }, { status: 404, statusText: 'Not Found' });

    await expect(result).rejects.toMatchObject({ status: 404 });
  });
});
