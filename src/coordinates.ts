export interface Coordinates {
  latitude: number;
  longitude: number;
}

export function parseCoordinate(input: string, limit: number): number | null {
  // Запятая тоже годится, а пустая строка — это не ноль.
  const value = input.trim().replace(',', '.').replace('−', '-');
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)) return null;

  const degrees = Number(value);
  return Math.abs(degrees) <= limit ? degrees : null;
}

function showError(input: HTMLInputElement, message: string): void {
  input.setAttribute('aria-invalid', String(Boolean(message)));
  input.parentElement!.querySelector('small')!.textContent = message;
}

export function prepareField(input: HTMLInputElement, widgetId: number): void {
  const error = input.parentElement!.querySelector('small')!;
  error.id = input.name + '-error-' + widgetId;
  input.setAttribute('aria-describedby', error.id);
  input.addEventListener('input', () => showError(input, ''));
}

function validate(input: HTMLInputElement, limit: number): number | null {
  const value = parseCoordinate(input.value, limit);
  const message = 'Введите число от −' + limit + ' до ' + limit;
  showError(input, value === null ? message : '');
  return value;
}

export function readCoordinates(form: HTMLFormElement): Coordinates | null {
  const latitude = validate(form.querySelector('[name="latitude"]')!, 90);
  const longitude = validate(form.querySelector('[name="longitude"]')!, 180);
  if (latitude === null || longitude === null) {
    form.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus();
    return null;
  }
  return { latitude, longitude };
}
