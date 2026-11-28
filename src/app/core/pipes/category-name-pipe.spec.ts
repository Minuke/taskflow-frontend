import { buildCategory } from '../../../testing/factories';
import { CategoryNamePipe } from './category-name.pipe';

describe('CategoryNamePipe', () => {
  const pipe = new CategoryNamePipe();
  const categories = [
    buildCategory({ id: 1, name: 'Trabajo' }),
    buildCategory({ id: 2, name: 'Casa' }),
  ];

  it('devuelve el nombre de la categoría indicada', () => {
    expect(pipe.transform(2, categories)).toBe('Casa');
  });

  it('devuelve "Sin categoría" si la tarea no tiene categoría', () => {
    expect(pipe.transform(null, categories)).toBe('Sin categoría');
  });

  it('devuelve "Sin categoría" si la categoría no está en la lista', () => {
    expect(pipe.transform(99, categories)).toBe('Sin categoría');
  });

  it('devuelve "Sin categoría" con una lista vacía', () => {
    expect(pipe.transform(1, [])).toBe('Sin categoría');
  });
});
