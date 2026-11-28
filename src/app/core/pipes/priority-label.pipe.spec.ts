import { Priority } from '@core/models/priority.enum';
import { PriorityLabelPipe } from './priority-label.pipe';

describe('PriorityLabelPipe', () => {
  const pipe = new PriorityLabelPipe();

  it.each([
    [Priority.Low, 'Baja'],
    [Priority.Medium, 'Media'],
    [Priority.High, 'Alta'],
  ])('traduce %s como "%s"', (priority, label) => {
    expect(pipe.transform(priority)).toBe(label);
  });
});
