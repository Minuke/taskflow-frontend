import { type HttpParameterCodec, HttpParams } from '@angular/common/http';

// HttpParams deja sin codificar el "+" y el servidor lo lee como un espacio ("c++" llegaría como "c  ").
// Este codec codifica todo con encodeURIComponent.
class StrictHttpParameterCodec implements HttpParameterCodec {
  encodeKey(key: string): string {
    return encodeURIComponent(key);
  }

  encodeValue(value: string): string {
    return encodeURIComponent(value);
  }

  decodeKey(key: string): string {
    return decodeURIComponent(key);
  }

  decodeValue(value: string): string {
    return decodeURIComponent(value);
  }
}

export function createHttpParams(): HttpParams {
  return new HttpParams({ encoder: new StrictHttpParameterCodec() });
}
