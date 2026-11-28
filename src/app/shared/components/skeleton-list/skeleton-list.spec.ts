import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { queryAll } from '../../../../testing/dom';
import { SkeletonList } from './skeleton-list';

describe('SkeletonList', () => {
  let fixture: ComponentFixture<SkeletonList>;

  const rows = () => queryAll(fixture, '.skeleton-row');

  beforeEach(async () => {
    fixture = TestBed.createComponent(SkeletonList);
    await fixture.whenStable();
  });

  it('muestra 5 filas por defecto', () => {
    expect(rows()).toHaveLength(5);
  });

  it('muestra las filas indicadas', async () => {
    fixture.componentRef.setInput('rows', 3);
    await fixture.whenStable();

    expect(rows()).toHaveLength(3);
  });

  it('no muestra filas si se indica 0', async () => {
    fixture.componentRef.setInput('rows', 0);
    await fixture.whenStable();

    expect(rows()).toHaveLength(0);
  });

  it('se actualiza cuando cambia el número de filas', async () => {
    fixture.componentRef.setInput('rows', 2);
    await fixture.whenStable();
    fixture.componentRef.setInput('rows', 7);
    await fixture.whenStable();

    expect(rows()).toHaveLength(7);
  });
});
