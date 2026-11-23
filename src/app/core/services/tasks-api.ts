import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import type { Task } from '@core/models/task.model';
import type { TaskPayload } from '@core/models/task-payload.model';
import { environment } from '@env/environment';
import { firstValueFrom } from 'rxjs';

@Service()
export class TasksApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/tasks`;

  create(payload: TaskPayload): Promise<Task> {
    return firstValueFrom(this.http.post<Task>(this.baseUrl, payload));
  }

  update(id: number, payload: TaskPayload): Promise<Task> {
    return firstValueFrom(this.http.put<Task>(`${this.baseUrl}/${id}`, payload));
  }

  complete(id: number): Promise<Task> {
    return firstValueFrom(this.http.patch<Task>(`${this.baseUrl}/${id}/complete`, null));
  }

  delete(id: number): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${this.baseUrl}/${id}`));
  }

  uploadImage(id: number, file: File): Promise<Task> {
    // multipart/form-data: el navegador fija la cabecera con su boundary, no se declara a mano.
    // El campo se llama "file", como espera el backend.
    const body = new FormData();
    body.append('file', file);
    return firstValueFrom(this.http.post<Task>(`${this.baseUrl}/${id}/image`, body));
  }

  deleteImage(id: number): Promise<Task> {
    return firstValueFrom(this.http.delete<Task>(`${this.baseUrl}/${id}/image`));
  }
}
