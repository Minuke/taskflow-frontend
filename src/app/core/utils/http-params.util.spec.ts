import { createHttpParams } from '@core/utils/http-params.util';

describe('createHttpParams', () => {
  it('codifica el "+" para que el servidor no lo lea como un espacio', () => {
    const params = createHttpParams().set('search', 'c++');

    expect(params.toString()).toBe('search=c%2B%2B');
  });

  it('codifica espacios, símbolos y acentos', () => {
    const params = createHttpParams().set('search', 'más & menos');

    expect(params.toString()).toBe('search=m%C3%A1s%20%26%20menos');
  });

  it('combina varios parámetros', () => {
    const params = createHttpParams().set('status', 'all').set('page', 2);

    expect(params.toString()).toBe('status=all&page=2');
  });

  it('permite leer el valor original', () => {
    const params = createHttpParams().set('search', 'c++');

    expect(params.get('search')).toBe('c++');
  });
});
