import { prepareField, readCoordinates } from './coordinates.js';
import type { Coordinates } from './coordinates.js';
import { renderMap } from './map.js';
import { condition, fetchWeather } from './weather.js';
import type { Weather } from './weather.js';

const icons = ['sun', 'moon', 'cloud', 'fog', 'rain', 'snow', 'storm', 'night'];
const decimal = new Intl.NumberFormat('ru', { maximumFractionDigits: 1 });

export class Widget {
  readonly card = document.querySelector<HTMLTemplateElement>('#widget')!
    .content.querySelector('article')!.cloneNode(true) as HTMLElement;
  private form = this.card.querySelector('form')!;
  private result = this.card.querySelector('section')!;
  private request?: AbortController;
  private clock?: number;

  constructor(id: number) {
    this.card.setAttribute('aria-label', 'Виджет погоды ' + id);
    this.form.querySelectorAll('input').forEach(input => prepareField(input, id));
    this.form.addEventListener('submit', event => {
      event.preventDefault();
      const point = readCoordinates(this.form);
      if (point) this.load(point);
    });
    this.form.addEventListener('input', () => this.reset());
    this.card.querySelector('.locate')!.addEventListener('click', () => this.locate());
    this.card.querySelector('.remove')!.addEventListener('click', () => {
      this.reset();
      this.card.remove();
      document.querySelector<HTMLButtonElement>('#add')!.focus();
    });
  }

  private status(message = '', error = ''): void {
    this.form.querySelectorAll('button').forEach(button => button.disabled = Boolean(message));
    this.form.querySelector('button span')!.textContent = message || 'Показать погоду';
    this.form.querySelector('.error')!.textContent = error;
    this.form.setAttribute('aria-busy', String(Boolean(message)));
  }

  private reset(): void {
    // Старый ответ уже не нужен, если координаты успели поменять.
    this.request?.abort();
    window.clearInterval(this.clock);
    this.result.hidden = true;
    this.result.querySelector('.map')!.replaceChildren();
    this.setIcon('partly');
    this.status();
  }

  private async load(point: Coordinates): Promise<void> {
    this.reset();
    this.request = new AbortController();
    const { signal } = this.request;
    this.status('Загружаем погоду…');
    try {
      const weather = await fetchWeather(point, AbortSignal.any([signal, AbortSignal.timeout(15000)]));
      if (signal.aborted) return;
      this.render(weather, point);
      this.status();
    } catch {
      if (!signal.aborted) {
        this.status('', 'Не удалось получить погоду. Проверьте соединение и попробуйте ещё раз.');
      }
    }
  }

  private locate(): void {
    this.reset();
    if (!navigator.geolocation) {
      this.status('', 'Геолокация недоступна. Введите координаты вручную.');
      return;
    }
    this.request = new AbortController();
    const { signal } = this.request;
    this.status('Определяем координаты…');
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (signal.aborted) return;
      this.form.querySelector<HTMLInputElement>('[name="latitude"]')!.value = coords.latitude.toFixed(5);
      this.form.querySelector<HTMLInputElement>('[name="longitude"]')!.value = coords.longitude.toFixed(5);
      const point = readCoordinates(this.form);
      if (point) this.load(point);
    }, () => {
      if (!signal.aborted) this.status('', 'Не удалось определить место. Введите координаты вручную.');
    }, { timeout: 10000 });
  }

  private setIcon(icon: string): void {
    const image = this.card.querySelector<HTMLElement>('.illustration')!;
    const index = icons.indexOf(icon);
    image.toggleAttribute('data-icon', index >= 0);
    const x = (index % 4) * 100 / 3;
    image.style.backgroundPosition = index < 0 ? '' : x + '% ' + (index < 4 ? '0%' : '100%');
  }

  private showTime(timeZone: string): void {
    const format = new Intl.DateTimeFormat('ru', { timeZone, hour: '2-digit', minute: '2-digit' });
    const time = this.result.querySelector('.time')!;
    const update = () => time.textContent = format.format(new Date());
    update();
    this.clock = window.setInterval(update, 1000);
  }

  private render(weather: Weather, point: Coordinates): void {
    const { text, icon } = condition(weather.code, weather.daylight);
    this.setIcon(icon);
    this.result.querySelector('strong')!.textContent = decimal.format(weather.temperature) + '°C';
    this.result.querySelector('.description')!.textContent = text;
    this.result.querySelector('.wind')!.textContent = decimal.format(weather.wind) + ' м/с';
    this.result.querySelector('.humidity')!.textContent = weather.humidity + '%';
    this.showTime(weather.timeZone);
    renderMap(this.result.querySelector('.map')!, point);
    this.result.hidden = false;
    // Пока шёл запрос, пользователь мог перейти к соседней карточке.
    if (document.activeElement === document.body || this.card.matches(':focus-within')) {
      this.result.scrollIntoView({ block: 'nearest' });
    }
  }
}
