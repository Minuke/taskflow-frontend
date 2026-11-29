import { HttpTestingController } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { CategoriesStore } from '@core/services/categories-store';
import { environment } from '@env/environment';
import { queryOne, settle, textOf } from '../../../../../testing/dom';
import { buildDashboardStats } from '../../../../../testing/factories';
import { DashboardPage } from './dashboard-page';

describe('DashboardPage', () => {
  let fixture: ComponentFixture<DashboardPage>;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: CategoriesStore, useValue: { userCategories: signal([]) } }],
    });
    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(DashboardPage);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('muestra el resumen del dashboard con los datos del backend', async () => {
    httpMock.expectOne(`${environment.apiUrl}/dashboard`).flush({
      summary: buildDashboardStats({ total: 0 }),
      upcoming: [],
      priority: [],
      recent: [],
    });
    await settle(fixture);

    expect(textOf(queryOne(fixture, 'app-dashboard-overview h2'))).toBe('Dashboard');
    expect(queryOne(fixture, 'app-dashboard-empty-state')).not.toBeNull();
  });
});
