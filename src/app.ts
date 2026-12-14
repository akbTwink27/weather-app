import { Widget } from './widget.js';

const dashboard = document.querySelector('main')!;
const addButton = document.querySelector<HTMLButtonElement>('#add')!;
let nextId = 1;

function addWidget(): HTMLElement {
  const widget = new Widget(nextId++);
  dashboard.append(widget.card);
  return widget.card;
}

addButton.addEventListener('click', () => {
  const card = addWidget();
  card.querySelector('input')!.focus({ preventScroll: true });
  card.scrollIntoView({ block: 'center' });
});

addWidget();
