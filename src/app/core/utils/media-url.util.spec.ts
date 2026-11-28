import { environment } from '@env/environment';
import { mediaUrl } from './media-url.util';

describe('mediaUrl', () => {
  it('antepone la URL de la API a la ruta relativa', () => {
    expect(mediaUrl('/media/tasks/1.png')).toBe(`${environment.apiUrl}/media/tasks/1.png`);
  });
});
