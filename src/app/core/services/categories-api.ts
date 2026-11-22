import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import type { Category } from '@core/models/category.model';
import type { CategoryPayload } from '@core/models/category-payload.model';
import { environment } from '@env/environment';
import { firstValueFrom } from 'rxjs';

@Service()
export class CategoriesApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/categories`;

  create(payload: CategoryPayload): Promise<Category> {
    return firstValueFrom(this.http.post<Category>(this.baseUrl, payload));
  }

  update(id: number, payload: CategoryPayload): Promise<Category> {
    return firstValueFrom(this.http.put<Category>(`${this.baseUrl}/${id}`, payload));
  }

  delete(id: number): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${this.baseUrl}/${id}`));
  }
}
