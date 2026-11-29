# TaskFlow — Frontend

Aplicación web de gestión de tareas construida con **Angular 22** (zoneless, standalone, Signals y Signal Forms).

- Backend: `taskflow-backend` (FastAPI) → http://localhost:8000/docs

| Dashboard | Lista de tareas | Formulario |
|---|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Tareas](docs/screenshots/tasks.png) | ![Formulario](docs/screenshots/task-form.png) |

## Funcionalidades

- Registro, login, logout y **restauración de sesión** al recargar.
- Tareas: crear, editar, borrar, imagen, prioridad, fecha límite, horas estimadas.
- Categorías con CRUD.
- Filtros, orden y paginación **en servidor** (los filtros se recuerdan en `localStorage`, **por usuario**).
- Dashboard con contadores del backend.
- Errores de validación del servidor mostrados **campo a campo**, **toasts de éxito y de error** y aviso de sesión expirada.
- View Transitions entre páginas.

## Stack

| Área | Tecnología |
|---|---|
| Framework | Angular 22 (zoneless, standalone) |
| Estado | Signals, `linkedSignal` |
| Formularios | Signal Forms (`form`, `[formField]`, `submit`) |
| Lecturas HTTP | `httpResource()` |
| Escrituras HTTP | `HttpClient` + `firstValueFrom` |
| Calidad | Biome, Husky + lint-staged, SonarQube |

## Arranque rápido (menos de 10 minutos)

Necesitas el backend en marcha: sigue su README (base de datos, `.env`, `alembic upgrade head`, `python -m uvicorn app.main:app --reload`).

```bash
git clone <url-frontend> taskflow-frontend
cd taskflow-frontend
npm install
npm start
```

Abre http://localhost:4200 y crea una cuenta desde **Registro**, o entra con el usuario demo si has ejecutado el seed del backend (`demo@taskflow.dev` / `Demo1234!`).

Notas:
- Usa `localhost` (no `127.0.0.1`) para que la cookie de refresh y CORS funcionen.
- El backend debe tener `CORS_ORIGINS=http://localhost:4200`.
- Si cambias el puerto o la URL del backend, ajústalo en la configuración de la URL base de la API del proyecto.

## Scripts

| Comando | Acción |
|---|---|
| `npm start` | Servidor de desarrollo |
| `npm run build` | Build de producción |
| `npm test` | Tests unitarios (Vitest) |
| `npm run test:coverage` | Tests con cobertura (umbral mínimo del 90 %) |
| `npx biome check .` | Lint y formato |

## Arquitectura

```
src/app/
├── core/
│   ├── services/       # *-api (HTTP) y *-store (estado): auth, categories, tasks, notifications
│   ├── interceptors/   # auth-interceptor (Bearer + refresh)
│   ├── pipes/          # category-name
│   └── utils/          # http-error, form-errors, http-params, media-url
├── shared/components/  # toast-container, etc.
└── pages/ y components/  # una carpeta por componente
```

Patrón: `*-api` habla con HTTP; `*-store` expone signals y coordina; los componentes solo consumen el store.

## Decisiones técnicas

| Decisión | Motivo |
|---|---|
| `httpResource()` para lecturas, `HttpClient` para escrituras | `httpResource` es reactivo y solo cubre lecturas; las mutaciones necesitan control explícito |
| Access token solo en memoria | No es accesible desde `localStorage`; menor superficie XSS |
| Refresh en cookie httpOnly + interceptor | Renovación transparente; **single-flight** para que varias peticiones 401 no rompan la rotación |
| `provideAppInitializer` restaura sesión | El usuario sigue logueado tras recargar sin parpadeos |
| Filtros y paginación en servidor | Escala con muchos datos y evita cargar todo |
| Signal Forms | API actual de formularios basada en signals; errores del servidor se asignan al campo con `fieldTree` |
| Errores centralizados (`http-error.util`) | Un único sitio traduce errores HTTP a mensajes y campos |
| Imágenes servidas por el backend (`media-url.util`) | El front solo construye la URL; no gestiona almacenamiento |
| Sin `any`, sin genéricos propios, sin código duplicado | Mantenibilidad y legibilidad |
| `import type` para tipos | Regla de Biome (`useImportType`) |

## Calidad

- Biome (lint + formato) y Husky/lint-staged en pre-commit; SonarQube para análisis estático.
- **Tests unitarios con Vitest** (`@angular/build:unit-test`, jsdom): 571 tests, cobertura de sentencias ≈ 99,8 %. Umbral mínimo del 90 % configurado en `angular.json` (`coverageThresholds`); los `*.spec.ts` y `*.enum.ts` se excluyen de la cobertura.
- Soporte de tests común en `src/testing/` (factorías, helpers de DOM, proveedores).
- Los `.spec.ts` no se modifican sin acuerdo previo.
- Sin tests e2e (se descartó Playwright): los flujos se cubren con tests unitarios y el test de integración del backend.

## Limitaciones conocidas

- `debounced()` es una API experimental de Angular 22.
- Editar una tarea **vencida** sin cambiar su fecha: el validador del formulario la rechaza aunque el backend lo permita (pendiente de alinear).
- `todayIsoDate()` usa la fecha UTC; cerca de medianoche, "hoy" puede ser el día anterior en otras zonas horarias.
- `index.html` declara `lang="en"` (pendiente de cambiar a `es`) y algún plural sin singularizar ("1 tareas").
- El desplegable nativo `<select>` puede verse mal posicionado en algunas versiones de Chrome (bug del navegador; correcto en Firefox).