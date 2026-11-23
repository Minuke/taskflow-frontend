import { environment } from '@env/environment';

// Las imágenes se sirven desde el backend: la API devuelve una ruta relativa (/media/tasks/...).
export function mediaUrl(path: string): string {
  return `${environment.apiUrl}${path}`;
}
