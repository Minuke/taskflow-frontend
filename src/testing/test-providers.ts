import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

// Providers que se aplican a TODOS los tests. Un test puede sustituirlos con TestBed.configureTestingModule.
export default [provideHttpClient(), provideHttpClientTesting(), provideRouter([])];
