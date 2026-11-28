import { HttpErrorResponse } from '@angular/common/http';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { CategoriesStore } from '@core/services/categories-store';
import {
  blurField,
  formErrors,
  queryAll,
  queryOne,
  settle,
  submitForm,
  textOf,
  typeInto,
} from '../../../../../testing/dom';
import { buildCategory } from '../../../../../testing/factories';
import { CategoryForm } from './category-form';

describe('CategoryForm', () => {
  const categoriesStore = {
    create: vi.fn<CategoriesStore['create']>(),
    update: vi.fn<CategoriesStore['update']>(),
  };

  let fixture: ComponentFixture<CategoryForm>;

  const nameInput = () => queryOne<HTMLInputElement>(fixture, '#category-name');
  const descriptionInput = () => queryOne<HTMLTextAreaElement>(fixture, '#category-description');
  const submitButton = () => queryOne<HTMLButtonElement>(fixture, 'button[type="submit"]');
  const buttonLabels = () => queryAll(fixture, 'button').map(textOf);

  beforeEach(async () => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [{ provide: CategoriesStore, useValue: categoriesStore }],
    });
    fixture = TestBed.createComponent(CategoryForm);
    await fixture.whenStable();
  });

  describe('modo creación', () => {
    it('muestra los campos vacíos y el botón "Crear categoría" sin botón Cancelar', () => {
      expect(nameInput()?.value).toBe('');
      expect(descriptionInput()?.value).toBe('');
      expect(buttonLabels()).toEqual(['Crear categoría']);
    });

    it('tiene el botón desactivado mientras el formulario no es válido', () => {
      expect(submitButton()?.disabled).toBe(true);
    });

    describe('validación', () => {
      it('exige el nombre', async () => {
        await blurField(fixture, '#category-name');

        expect(formErrors(fixture)).toEqual(['El nombre es obligatorio.']);
      });

      it('el nombre debe tener al menos 2 caracteres', async () => {
        await typeInto(fixture, '#category-name', 'A');
        await blurField(fixture, '#category-name');

        expect(formErrors(fixture)).toEqual(['El nombre debe tener al menos 2 caracteres.']);
      });

      it('el nombre no puede superar los 40 caracteres', async () => {
        await typeInto(fixture, '#category-name', 'a'.repeat(41));
        await blurField(fixture, '#category-name');

        expect(formErrors(fixture)).toEqual(['El nombre no puede superar los 40 caracteres.']);
      });

      it('acepta un nombre de exactamente 40 caracteres', async () => {
        await typeInto(fixture, '#category-name', 'a'.repeat(40));
        await blurField(fixture, '#category-name');

        expect(formErrors(fixture)).toEqual([]);
      });

      it('la descripción no puede superar los 200 caracteres', async () => {
        await typeInto(fixture, '#category-description', 'a'.repeat(201));
        await blurField(fixture, '#category-description');

        expect(formErrors(fixture)).toEqual([
          'La descripción no puede superar los 200 caracteres.',
        ]);
      });
    });

    describe('envío', () => {
      it('crea la categoría, vacía el formulario y emite "saved"', async () => {
        categoriesStore.create.mockResolvedValue();
        const saved = vi.fn();
        fixture.componentInstance.saved.subscribe(saved);
        await typeInto(fixture, '#category-name', 'Casa');
        await typeInto(fixture, '#category-description', 'Tareas del hogar');

        await submitForm(fixture);

        expect(categoriesStore.create).toHaveBeenCalledWith({
          name: 'Casa',
          description: 'Tareas del hogar',
        });
        expect(saved).toHaveBeenCalledOnce();
        expect(nameInput()?.value).toBe('');
        expect(descriptionInput()?.value).toBe('');
        expect(formErrors(fixture)).toEqual([]);
      });

      it('envía la descripción como null si solo tiene espacios', async () => {
        categoriesStore.create.mockResolvedValue();
        await typeInto(fixture, '#category-name', 'Casa');
        await typeInto(fixture, '#category-description', '   ');

        await submitForm(fixture);

        expect(categoriesStore.create).toHaveBeenCalledWith({ name: 'Casa', description: null });
      });

      it('con datos no válidos no llama al servidor', async () => {
        await submitForm(fixture);

        expect(categoriesStore.create).not.toHaveBeenCalled();
        expect(formErrors(fixture)).toEqual(['El nombre es obligatorio.']);
      });

      it('un 422 muestra el mensaje bajo el campo y conserva lo escrito', async () => {
        categoriesStore.create.mockRejectedValue(
          new HttpErrorResponse({
            status: 422,
            error: {
              detail: 'Los datos enviados no son válidos.',
              errors: [{ field: 'name', message: 'Ya existe una categoría con ese nombre.' }],
            },
          }),
        );
        const saved = vi.fn();
        fixture.componentInstance.saved.subscribe(saved);
        await typeInto(fixture, '#category-name', 'Casa');

        await submitForm(fixture);

        expect(formErrors(fixture)).toEqual(['Ya existe una categoría con ese nombre.']);
        expect(nameInput()?.value).toBe('Casa');
        expect(saved).not.toHaveBeenCalled();
      });

      it('otro error muestra el texto por defecto', async () => {
        categoriesStore.create.mockRejectedValue(new Error('raro'));
        await typeInto(fixture, '#category-name', 'Casa');

        await submitForm(fixture);

        expect(formErrors(fixture)).toEqual([
          'No se ha podido guardar la categoría. Inténtalo de nuevo más tarde.',
        ]);
      });

      it('borra el error anterior al reintentar', async () => {
        categoriesStore.create.mockRejectedValueOnce(new Error('raro'));
        await typeInto(fixture, '#category-name', 'Casa');
        await submitForm(fixture);

        categoriesStore.create.mockResolvedValueOnce();
        await submitForm(fixture);

        expect(formErrors(fixture)).toEqual([]);
      });
    });
  });

  describe('modo edición', () => {
    const category = buildCategory({ id: 4, name: 'Trabajo', description: 'Oficina' });

    beforeEach(async () => {
      fixture.componentRef.setInput('category', category);
      await settle(fixture);
    });

    it('rellena los campos con la categoría y muestra "Guardar cambios" y "Cancelar"', () => {
      expect(nameInput()?.value).toBe('Trabajo');
      expect(descriptionInput()?.value).toBe('Oficina');
      expect(buttonLabels()).toEqual(['Guardar cambios', 'Cancelar']);
    });

    it('una categoría sin descripción deja el campo vacío', async () => {
      fixture.componentRef.setInput('category', buildCategory({ description: null }));
      await settle(fixture);

      expect(descriptionInput()?.value).toBe('');
    });

    it('se actualiza si cambia la categoría recibida', async () => {
      fixture.componentRef.setInput('category', buildCategory({ id: 9, name: 'Casa' }));
      await settle(fixture);

      expect(nameInput()?.value).toBe('Casa');
    });

    it('al guardar actualiza la categoría y emite "saved" sin vaciar el formulario', async () => {
      categoriesStore.update.mockResolvedValue();
      const saved = vi.fn();
      fixture.componentInstance.saved.subscribe(saved);
      await typeInto(fixture, '#category-name', 'Trabajo remoto');

      await submitForm(fixture);

      expect(categoriesStore.update).toHaveBeenCalledWith(4, {
        name: 'Trabajo remoto',
        description: 'Oficina',
      });
      expect(categoriesStore.create).not.toHaveBeenCalled();
      expect(saved).toHaveBeenCalledOnce();
      expect(nameInput()?.value).toBe('Trabajo remoto');
    });

    it('el botón Cancelar emite "cancelled"', async () => {
      const cancelled = vi.fn();
      fixture.componentInstance.cancelled.subscribe(cancelled);

      queryAll<HTMLButtonElement>(fixture, 'button')
        .find((button) => textOf(button) === 'Cancelar')
        ?.click();

      expect(cancelled).toHaveBeenCalledOnce();
    });

    it('si falla al guardar muestra el error y no emite "saved"', async () => {
      categoriesStore.update.mockRejectedValue(new Error('raro'));
      const saved = vi.fn();
      fixture.componentInstance.saved.subscribe(saved);

      await submitForm(fixture);

      expect(formErrors(fixture)).toEqual([
        'No se ha podido guardar la categoría. Inténtalo de nuevo más tarde.',
      ]);
      expect(saved).not.toHaveBeenCalled();
    });
  });
});
