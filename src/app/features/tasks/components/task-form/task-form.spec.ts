import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Priority } from '@core/models/priority.enum';
import { CategoriesStore } from '@core/services/categories-store';
import { TasksStore } from '@core/services/tasks-store';
import { todayIsoDate } from '@core/utils/task-date.utils';
import {
  blurField,
  clickButton,
  formErrors,
  queryAll,
  queryOne,
  selectOption,
  settle,
  submitForm,
  textOf,
  typeInto,
} from '../../../../../testing/dom';
import { buildCategoryListItem, buildTask } from '../../../../../testing/factories';
import { TaskForm } from './task-form';

describe('TaskForm', () => {
  const tasksStore = {
    create: vi.fn<TasksStore['create']>(),
    update: vi.fn<TasksStore['update']>(),
    uploadImage: vi.fn<TasksStore['uploadImage']>(),
    removeImage: vi.fn<TasksStore['removeImage']>(),
  };
  const userCategories = signal([
    buildCategoryListItem({ id: 1, name: 'Trabajo' }),
    buildCategoryListItem({ id: 2, name: 'Casa' }),
  ]);
  const created = buildTask({ id: 50 });

  let fixture: ComponentFixture<TaskForm>;

  const title = () => queryOne<HTMLInputElement>(fixture, '#task-title');
  const description = () => queryOne<HTMLTextAreaElement>(fixture, '#task-description');
  const priority = () => queryOne<HTMLSelectElement>(fixture, '#task-priority');
  const hours = () => queryOne<HTMLInputElement>(fixture, '#task-hours');
  const dueDate = () => queryOne<HTMLInputElement>(fixture, '#task-due-date');
  const category = () => queryOne<HTMLSelectElement>(fixture, '#task-category');
  const submitButton = () => queryOne<HTMLButtonElement>(fixture, 'button[type="submit"]');
  const buttonLabels = () => queryAll(fixture, 'button').map(textOf);
  const preview = () => queryOne<HTMLImageElement>(fixture, '.task-image-preview img');

  async function render(inputs: Record<string, unknown> = {}): Promise<void> {
    fixture = TestBed.createComponent(TaskForm);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    await settle(fixture);
  }

  async function chooseFile(file: File): Promise<void> {
    const input = queryOne<HTMLInputElement>(fixture, '#task-image');
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    input?.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  }

  const pngFile = (name = 'foto.png', size = 100) =>
    new File([new Uint8Array(size)], name, { type: 'image/png' });

  const imageReady = () => vi.waitFor(() => expect(preview()).not.toBeNull());

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [
        { provide: TasksStore, useValue: tasksStore },
        { provide: CategoriesStore, useValue: { userCategories } },
      ],
    });
  });

  describe('modo creación', () => {
    beforeEach(async () => {
      await render();
    });

    it('muestra los valores por defecto y el botón "Crear tarea" sin Cancelar', () => {
      expect(title()?.value).toBe('');
      expect(description()?.value).toBe('');
      expect(priority()?.value).toBe('medium');
      expect(hours()?.value).toBe('0');
      expect(dueDate()?.value).toBe('');
      expect(category()?.value).toBe('');
      expect(buttonLabels()).toEqual(['Crear tarea']);
    });

    it('tiene el botón desactivado mientras el formulario no es válido', () => {
      expect(submitButton()?.disabled).toBe(true);
    });

    it('lo activa cuando el título es válido', async () => {
      await typeInto(fixture, '#task-title', 'Leer');

      expect(submitButton()?.disabled).toBe(false);
    });

    it('la fecha límite no permite elegir días anteriores a hoy', () => {
      expect(dueDate()?.getAttribute('min')).toBe(todayIsoDate());
    });

    it('la lista de categorías ofrece "Sin categoría" y las del usuario', () => {
      expect(queryAll(fixture, '#task-category option').map(textOf)).toEqual([
        'Sin categoría',
        'Trabajo',
        'Casa',
      ]);
    });

    it('la lista de prioridades ofrece baja, media y alta', () => {
      expect(queryAll(fixture, '#task-priority option').map(textOf)).toEqual([
        'Baja',
        'Media',
        'Alta',
      ]);
    });

    describe('validación', () => {
      it('exige el título', async () => {
        await blurField(fixture, '#task-title');

        expect(formErrors(fixture)).toEqual(['El título es obligatorio.']);
      });

      it('el título debe tener al menos 3 caracteres', async () => {
        await typeInto(fixture, '#task-title', 'ab');
        await blurField(fixture, '#task-title');

        expect(formErrors(fixture)).toEqual(['El título debe tener al menos 3 caracteres.']);
      });

      it('el título no puede superar los 80 caracteres', async () => {
        await typeInto(fixture, '#task-title', 'a'.repeat(81));
        await blurField(fixture, '#task-title');

        expect(formErrors(fixture)).toEqual(['El título no puede superar los 80 caracteres.']);
      });

      it('acepta un título de exactamente 3 y de exactamente 80 caracteres', async () => {
        for (const value of ['abc', 'a'.repeat(80)]) {
          await typeInto(fixture, '#task-title', value);
          await blurField(fixture, '#task-title');

          expect(formErrors(fixture)).toEqual([]);
        }
      });

      it('la descripción no puede superar los 500 caracteres', async () => {
        await typeInto(fixture, '#task-description', 'a'.repeat(501));
        await blurField(fixture, '#task-description');

        expect(formErrors(fixture)).toEqual([
          'La descripción no puede superar los 500 caracteres.',
        ]);
      });

      it('las horas estimadas no pueden ser negativas', async () => {
        await typeInto(fixture, '#task-hours', '-1');
        await blurField(fixture, '#task-hours');

        expect(formErrors(fixture)).toEqual(['Las horas estimadas no pueden ser negativas.']);
      });

      it('acepta 0 horas y decimales', async () => {
        await typeInto(fixture, '#task-hours', '1.25');
        await blurField(fixture, '#task-hours');

        expect(formErrors(fixture)).toEqual([]);
      });

      it('las horas estimadas son obligatorias', async () => {
        await typeInto(fixture, '#task-hours', '');
        await blurField(fixture, '#task-hours');

        expect(formErrors(fixture)).toEqual(['Las horas estimadas son obligatorias.']);
      });

      it('la fecha límite no puede ser anterior a hoy', async () => {
        await typeInto(fixture, '#task-due-date', '2000-01-01');
        await blurField(fixture, '#task-due-date');

        expect(formErrors(fixture)).toEqual(['La fecha límite no puede ser anterior a hoy.']);
      });

      it('acepta como fecha límite el día de hoy', async () => {
        await typeInto(fixture, '#task-due-date', todayIsoDate());
        await blurField(fixture, '#task-due-date');

        expect(formErrors(fixture)).toEqual([]);
      });

      it('no muestra errores hasta que el campo se toca', async () => {
        await typeInto(fixture, '#task-title', 'ab');

        expect(formErrors(fixture)).toEqual([]);
      });
    });

    describe('envío', () => {
      it('con datos no válidos no llama al servidor', async () => {
        await submitForm(fixture);

        expect(tasksStore.create).not.toHaveBeenCalled();
      });

      it('crea la tarea con todos los campos y emite "saved"', async () => {
        tasksStore.create.mockResolvedValue(created);
        const saved = vi.fn();
        fixture.componentInstance.saved.subscribe(saved);
        await typeInto(fixture, '#task-title', 'Preparar informe');
        await typeInto(fixture, '#task-description', '  Revisar cifras  ');
        await selectOption(fixture, '#task-priority', 'high');
        await typeInto(fixture, '#task-hours', '2.5');
        await typeInto(fixture, '#task-due-date', '2999-12-31');
        await selectOption(fixture, '#task-category', '2');

        await submitForm(fixture);

        expect(tasksStore.create).toHaveBeenCalledWith({
          title: 'Preparar informe',
          description: 'Revisar cifras',
          priority: Priority.High,
          estimatedHours: 2.5,
          dueDate: '2999-12-31',
          categoryId: 2,
        });
        expect(saved).toHaveBeenCalledOnce();
      });

      it('envía description, dueDate y categoryId como null si están vacíos', async () => {
        tasksStore.create.mockResolvedValue(created);
        await typeInto(fixture, '#task-title', 'Leer');
        await typeInto(fixture, '#task-description', '   ');

        await submitForm(fixture);

        expect(tasksStore.create).toHaveBeenCalledWith({
          title: 'Leer',
          description: null,
          priority: Priority.Medium,
          estimatedHours: 0,
          dueDate: null,
          categoryId: null,
        });
      });

      it('tras crear vacía el formulario y no muestra errores', async () => {
        tasksStore.create.mockResolvedValue(created);
        await typeInto(fixture, '#task-title', 'Leer');
        await typeInto(fixture, '#task-hours', '3');

        await submitForm(fixture);

        expect(title()?.value).toBe('');
        expect(hours()?.value).toBe('0');
        expect(priority()?.value).toBe('medium');
        expect(formErrors(fixture)).toEqual([]);
      });

      it('un 422 muestra el mensaje bajo el campo y conserva lo escrito', async () => {
        tasksStore.create.mockRejectedValue(
          new HttpErrorResponse({
            status: 422,
            error: {
              detail: 'Los datos enviados no son válidos.',
              errors: [{ field: 'title', message: 'Ya existe una tarea con ese título.' }],
            },
          }),
        );
        const saved = vi.fn();
        fixture.componentInstance.saved.subscribe(saved);
        await typeInto(fixture, '#task-title', 'Leer');

        await submitForm(fixture);

        expect(formErrors(fixture)).toEqual(['Ya existe una tarea con ese título.']);
        expect(title()?.value).toBe('Leer');
        expect(saved).not.toHaveBeenCalled();
      });

      it('otro error muestra el texto por defecto', async () => {
        tasksStore.create.mockRejectedValue(new Error('raro'));
        await typeInto(fixture, '#task-title', 'Leer');

        await submitForm(fixture);

        expect(formErrors(fixture)).toEqual([
          'No se ha podido guardar la tarea. Inténtalo de nuevo más tarde.',
        ]);
      });

      it('borra el error anterior al reintentar', async () => {
        tasksStore.create.mockRejectedValueOnce(new Error('raro'));
        await typeInto(fixture, '#task-title', 'Leer');
        await submitForm(fixture);

        tasksStore.create.mockResolvedValueOnce(created);
        await submitForm(fixture);

        expect(formErrors(fixture)).toEqual([]);
      });
    });
  });

  describe('categoría preseleccionada', () => {
    it('la selecciona y bloquea el desplegable', async () => {
      await render({ presetCategoryId: '2' });

      expect(category()?.value).toBe('2');
      expect(category()?.disabled).toBe(true);
    });

    it('al crear la tarea usa esa categoría', async () => {
      tasksStore.create.mockResolvedValue(created);
      await render({ presetCategoryId: '2' });
      await typeInto(fixture, '#task-title', 'Leer');

      await submitForm(fixture);

      expect(tasksStore.create).toHaveBeenCalledWith(expect.objectContaining({ categoryId: 2 }));
    });

    it('sin preselección el desplegable está habilitado', async () => {
      await render();

      expect(category()?.disabled).toBe(false);
    });

    it('en modo edición la preselección no bloquea la categoría', async () => {
      await render({ task: buildTask({ categoryId: 1 }), presetCategoryId: '2' });

      expect(category()?.disabled).toBe(false);
      expect(category()?.value).toBe('1');
    });
  });

  describe('modo edición', () => {
    const task = buildTask({
      id: 9,
      title: 'Preparar informe',
      description: 'Revisar cifras',
      priority: Priority.High,
      estimatedHours: 4,
      dueDate: '2999-12-31',
      categoryId: 1,
    });

    beforeEach(async () => {
      await render({ task });
    });

    it('rellena todos los campos con la tarea', () => {
      expect(title()?.value).toBe('Preparar informe');
      expect(description()?.value).toBe('Revisar cifras');
      expect(priority()?.value).toBe('high');
      expect(hours()?.value).toBe('4');
      expect(dueDate()?.value).toBe('2999-12-31');
      expect(category()?.value).toBe('1');
    });

    it('muestra "Guardar cambios" y "Cancelar"', () => {
      expect(buttonLabels()).toEqual(['Guardar cambios', 'Cancelar']);
    });

    it('una tarea sin descripción, fecha ni categoría deja esos campos vacíos', async () => {
      fixture.componentRef.setInput(
        'task',
        buildTask({ description: null, dueDate: null, categoryId: null }),
      );
      await settle(fixture);

      expect(description()?.value).toBe('');
      expect(dueDate()?.value).toBe('');
      expect(category()?.value).toBe('');
    });

    it('se actualiza si cambia la tarea recibida', async () => {
      fixture.componentRef.setInput('task', buildTask({ id: 10, title: 'Otra tarea' }));
      await settle(fixture);

      expect(title()?.value).toBe('Otra tarea');
    });

    it('"Cancelar" emite "cancelled"', async () => {
      const cancelled = vi.fn();
      fixture.componentInstance.cancelled.subscribe(cancelled);

      await clickButton(fixture, 'Cancelar');

      expect(cancelled).toHaveBeenCalledOnce();
    });

    it('al guardar actualiza la tarea, emite "saved" y no vacía el formulario', async () => {
      tasksStore.update.mockResolvedValue(task);
      const saved = vi.fn();
      fixture.componentInstance.saved.subscribe(saved);
      await typeInto(fixture, '#task-title', 'Título nuevo');

      await submitForm(fixture);

      expect(tasksStore.update).toHaveBeenCalledWith(9, {
        title: 'Título nuevo',
        description: 'Revisar cifras',
        priority: Priority.High,
        estimatedHours: 4,
        dueDate: '2999-12-31',
        categoryId: 1,
      });
      expect(tasksStore.create).not.toHaveBeenCalled();
      expect(saved).toHaveBeenCalledOnce();
      expect(title()?.value).toBe('Título nuevo');
    });

    it('un 422 al actualizar se muestra bajo el campo', async () => {
      tasksStore.update.mockRejectedValue(
        new HttpErrorResponse({
          status: 422,
          error: {
            detail: 'x',
            errors: [{ field: 'dueDate', message: 'Fecha no válida.' }],
          },
        }),
      );

      await submitForm(fixture);

      expect(formErrors(fixture)).toEqual(['Fecha no válida.']);
    });
  });

  describe('imagen', () => {
    describe('selección', () => {
      beforeEach(async () => {
        await render();
      });

      it('sin imagen no muestra vista previa', () => {
        expect(preview()).toBeNull();
      });

      it('una imagen válida muestra su vista previa', async () => {
        await chooseFile(pngFile());

        await imageReady();

        expect(preview()?.getAttribute('src')).toMatch(/^data:image\/png;base64,/);
        expect(preview()?.getAttribute('alt')).toBe('Vista previa de la imagen de la tarea');
      });

      it('rechaza un formato no permitido', async () => {
        await chooseFile(new File(['x'], 'doc.pdf', { type: 'application/pdf' }));

        expect(formErrors(fixture)).toEqual([
          'Formato no permitido. Usa una imagen JPEG, PNG o WEBP.',
        ]);
        expect(preview()).toBeNull();
      });

      it.each(['image/jpeg', 'image/png', 'image/webp'])('acepta %s', async (type) => {
        await chooseFile(new File([new Uint8Array(10)], 'a', { type }));

        await imageReady();

        expect(formErrors(fixture)).toEqual([]);
      });

      it('rechaza una imagen de más de 5 MB', async () => {
        await chooseFile(pngFile('grande.png', 5 * 1024 * 1024 + 1));

        expect(formErrors(fixture)).toEqual(['La imagen no puede superar los 5 MB.']);
        expect(preview()).toBeNull();
      });

      it('acepta una imagen de exactamente 5 MB', async () => {
        await chooseFile(pngFile('justa.png', 5 * 1024 * 1024));

        await imageReady();

        expect(formErrors(fixture)).toEqual([]);
      });

      it('elegir una imagen válida borra el error anterior', async () => {
        await chooseFile(new File(['x'], 'doc.pdf', { type: 'application/pdf' }));
        await chooseFile(pngFile());

        await imageReady();

        expect(formErrors(fixture)).toEqual([]);
      });

      it('si no se elige ningún archivo no cambia nada', async () => {
        const input = queryOne<HTMLInputElement>(fixture, '#task-image');
        Object.defineProperty(input, 'files', { value: [], configurable: true });
        input?.dispatchEvent(new Event('change'));
        await fixture.whenStable();

        expect(preview()).toBeNull();
        expect(formErrors(fixture)).toEqual([]);
      });

      it('"Quitar imagen" elimina la vista previa', async () => {
        await chooseFile(pngFile());
        await imageReady();

        await clickButton(fixture, 'Quitar imagen');

        expect(preview()).toBeNull();
      });
    });

    describe('al crear una tarea', () => {
      beforeEach(async () => {
        await render();
        await typeInto(fixture, '#task-title', 'Leer');
      });

      it('tras crearla sube la imagen elegida a la tarea nueva', async () => {
        tasksStore.create.mockResolvedValue(created);
        tasksStore.uploadImage.mockResolvedValue(created);
        const file = pngFile();
        await chooseFile(file);
        await imageReady();

        await submitForm(fixture);

        expect(tasksStore.uploadImage).toHaveBeenCalledWith(50, file);
      });

      it('sin imagen no llama a la subida ni al borrado', async () => {
        tasksStore.create.mockResolvedValue(created);

        await submitForm(fixture);

        expect(tasksStore.uploadImage).not.toHaveBeenCalled();
        expect(tasksStore.removeImage).not.toHaveBeenCalled();
      });

      it('tras crear con imagen se limpia la vista previa', async () => {
        tasksStore.create.mockResolvedValue(created);
        tasksStore.uploadImage.mockResolvedValue(created);
        await chooseFile(pngFile());
        await imageReady();

        await submitForm(fixture);

        expect(preview()).toBeNull();
      });

      describe('si la imagen falla', () => {
        beforeEach(async () => {
          tasksStore.create.mockResolvedValue(created);
          tasksStore.uploadImage.mockRejectedValueOnce(
            new HttpErrorResponse({ status: 400, error: { detail: 'Imagen corrupta.' } }),
          );
          await chooseFile(pngFile());
          await imageReady();
        });

        it('avisa de que la tarea se guardó pero la imagen no, y no emite "saved"', async () => {
          const saved = vi.fn();
          fixture.componentInstance.saved.subscribe(saved);

          await submitForm(fixture);

          expect(formErrors(fixture)).toEqual([
            'La tarea se ha guardado, pero la imagen no se ha actualizado. Imagen corrupta.',
          ]);
          expect(saved).not.toHaveBeenCalled();
        });

        it('el botón pasa a "Guardar cambios" y conserva lo escrito', async () => {
          await submitForm(fixture);

          expect(textOf(submitButton())).toBe('Guardar cambios');
          expect(title()?.value).toBe('Leer');
        });

        it('el reintento actualiza la tarea ya creada en vez de crear otra', async () => {
          await submitForm(fixture);
          tasksStore.update.mockResolvedValue(created);
          tasksStore.uploadImage.mockResolvedValueOnce(created);
          const saved = vi.fn();
          fixture.componentInstance.saved.subscribe(saved);

          await submitForm(fixture);

          expect(tasksStore.create).toHaveBeenCalledOnce();
          expect(tasksStore.update).toHaveBeenCalledWith(
            50,
            expect.objectContaining({ title: 'Leer' }),
          );
          expect(tasksStore.uploadImage).toHaveBeenCalledTimes(2);
          expect(saved).toHaveBeenCalledOnce();
        });

        it('tras un reintento correcto el formulario vuelve a modo creación', async () => {
          await submitForm(fixture);
          tasksStore.update.mockResolvedValue(created);
          tasksStore.uploadImage.mockResolvedValueOnce(created);

          await submitForm(fixture);

          expect(title()?.value).toBe('');
          expect(textOf(submitButton())).toBe('Crear tarea');
          expect(formErrors(fixture)).toEqual([]);
        });
      });
    });

    describe('al editar una tarea con imagen', () => {
      const task = buildTask({ id: 9, title: 'Preparar informe', image: '/media/tasks/foto.png' });

      beforeEach(async () => {
        tasksStore.update.mockResolvedValue(task);
        await render({ task });
      });

      it('muestra la imagen actual desde el backend', () => {
        expect(preview()?.getAttribute('src')).toBe('http://localhost:8000/media/tasks/foto.png');
      });

      it('sin tocar la imagen no la sube ni la borra', async () => {
        await submitForm(fixture);

        expect(tasksStore.uploadImage).not.toHaveBeenCalled();
        expect(tasksStore.removeImage).not.toHaveBeenCalled();
      });

      it('"Quitar imagen" oculta la imagen y al guardar la borra', async () => {
        tasksStore.removeImage.mockResolvedValue(task);
        await clickButton(fixture, 'Quitar imagen');
        expect(preview()).toBeNull();

        await submitForm(fixture);

        expect(tasksStore.removeImage).toHaveBeenCalledWith(9);
      });

      it('elegir otra imagen la sustituye y al guardar se sube', async () => {
        tasksStore.uploadImage.mockResolvedValue(task);
        const file = pngFile('nueva.png');
        await chooseFile(file);
        await vi.waitFor(() => expect(preview()?.getAttribute('src')).toMatch(/^data:image\/png/));

        await submitForm(fixture);

        expect(tasksStore.uploadImage).toHaveBeenCalledWith(9, file);
        expect(tasksStore.removeImage).not.toHaveBeenCalled();
      });

      it('quitar la imagen nueva también deja la tarea sin imagen al guardar', async () => {
        tasksStore.removeImage.mockResolvedValue(task);
        await chooseFile(pngFile('nueva.png'));
        await vi.waitFor(() => expect(preview()?.getAttribute('src')).toMatch(/^data:image\/png/));

        await clickButton(fixture, 'Quitar imagen');
        expect(preview()).toBeNull();
        await submitForm(fixture);

        expect(tasksStore.uploadImage).not.toHaveBeenCalled();
        expect(tasksStore.removeImage).toHaveBeenCalledWith(9);
      });

      it('si borrar la imagen falla avisa con el motivo', async () => {
        tasksStore.removeImage.mockRejectedValue(new Error('raro'));
        await clickButton(fixture, 'Quitar imagen');

        await submitForm(fixture);

        expect(formErrors(fixture)).toEqual([
          'La tarea se ha guardado, pero la imagen no se ha actualizado. Inténtalo de nuevo.',
        ]);
      });
    });

    describe('al editar una tarea sin imagen', () => {
      it('elegir y quitar una imagen no llama al borrado del servidor', async () => {
        tasksStore.update.mockResolvedValue(buildTask({ id: 9 }));
        await render({ task: buildTask({ id: 9, image: null }) });
        await chooseFile(pngFile());
        await imageReady();
        await clickButton(fixture, 'Quitar imagen');

        await submitForm(fixture);

        expect(tasksStore.removeImage).not.toHaveBeenCalled();
        expect(tasksStore.uploadImage).not.toHaveBeenCalled();
      });
    });

    it('al cambiar la tarea recibida se descarta la imagen pendiente', async () => {
      await render({ task: buildTask({ id: 9 }) });
      await chooseFile(pngFile());
      await imageReady();

      fixture.componentRef.setInput('task', buildTask({ id: 10 }));
      await settle(fixture);

      expect(preview()).toBeNull();
    });
  });
});
