import type { Coordinates } from './coordinates.js';

function mapUrl({ latitude, longitude }: Coordinates): URL {
  const url = new URL('https://www.openstreetmap.org/export/embed.html');
  const height = 0.045;
  const width = height * 2 / Math.cos(latitude * Math.PI / 180);
  const bounds = [longitude - width, latitude - height, longitude + width, latitude + height];
  url.searchParams.set('bbox', bounds.join(','));
  url.searchParams.set('layer', 'mapnik');
  // Ставим метку там, где попросили. Метеосетка иногда сдвигает точку.
  url.searchParams.set('marker', [latitude, longitude].join(','));
  return url;
}

function polarMap({ latitude, longitude }: Coordinates): HTMLElement {
  const north = latitude > 0;
  const image = new Image();
  image.src = north ? './north.jpg' : './south.jpg';
  image.alt = north ? 'Арктика' : 'Антарктика';

  // На снимках NASA полюс в центре, а нулевой меридиан повёрнут по-разному.
  const angle = (longitude + (north ? 45 : 0)) * Math.PI / 180;
  const radiusKm = (90 - Math.abs(latitude)) * (north ? 108.33 : 108.65);
  const marker = document.createElement('span');
  marker.className = 'marker';
  // Снимки охватывают 9600 × 4800 км. Переводим смещение в проценты.
  marker.style.left = 50 + 100 * radiusKm * Math.sin(angle) / 9600 + '%';
  marker.style.top = 50 + 100 * radiusKm * Math.cos(angle) * Math.sign(latitude) / 4800 + '%';

  const map = document.createElement('div');
  map.className = 'polar';
  map.setAttribute('role', 'img');
  map.setAttribute('aria-label', image.alt + ', точка ' + latitude + ', ' + longitude);
  map.append(image, marker);
  return map;
}

export function renderMap(container: HTMLElement, point: Coordinates): void {
  // У обычной карты за 85-й параллелью заканчивается проекция.
  if (Math.abs(point.latitude) >= 85) {
    container.replaceChildren(polarMap(point));
    return;
  }
  const map = document.createElement('iframe');
  map.title = 'Карта точки ' + point.latitude + ', ' + point.longitude;
  map.src = mapUrl(point).href;
  container.replaceChildren(map);
}
