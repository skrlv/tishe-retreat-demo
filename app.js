import { ROOMS, localToday, addDays, calculateStay, money, plural } from './stay.js';
const $ = id => document.getElementById(id);
const form = $('stay-form'), arrival = $('arrival'), departure = $('departure'), guests = $('guests'), roomSelect = $('room');
const roomDialog = $('room-dialog'), estimateDialog = $('estimate-dialog');
let selectedRoom = 'forest';
const openers = new WeakMap();
const today = localToday();
arrival.min = today;
arrival.value = addDays(today, 14);
departure.min = addDays(arrival.value, 1);
departure.value = addDays(today, 17);
arrival.addEventListener('change', () => {
  if (arrival.value) {
    try {
      departure.min = addDays(arrival.value, 1);
      if (departure.value && departure.value <= arrival.value) departure.value = addDays(arrival.value, 1);
    } catch { /* Invalid date remains visible for the form's explicit validation. */ }
  }
  $('form-error').textContent = '';
});
form.addEventListener('input', () => { $('form-error').textContent = ''; });
function showDialog(dialog, trigger) {
  openers.set(dialog, trigger instanceof HTMLElement ? trigger : document.activeElement);
  dialog.showModal();
}
function closeDialog(dialog) {
  dialog.close();
}
for (const dialog of [roomDialog, estimateDialog]) {
  dialog.querySelector('.dialog-close').addEventListener('click', () => closeDialog(dialog));
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeDialog(dialog);
  });
  dialog.addEventListener('close', () => {
    const trigger = openers.get(dialog);
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
  });
}
for (const button of document.querySelectorAll('[data-room-details]')) {
  button.addEventListener('click', () => {
    selectedRoom = button.dataset.roomDetails;
    const room = ROOMS[selectedRoom];
    $('room-dialog-image').src = room.image;
    $('room-dialog-image').alt = room.alt;
    $('room-dialog-meta').textContent = `${room.area} М² / ДО ${room.capacity} ГОСТЕЙ`;
    $('room-dialog-title').textContent = room.title;
    $('room-dialog-text').textContent = room.description;
    $('room-dialog-features').replaceChildren(...room.features.map(feature => { const item = document.createElement('li'); item.textContent = feature; return item; }));
    $('room-dialog-price').textContent = `${money(room.rate)} / ночь`;
    showDialog(roomDialog, button);
  });
}
$('choose-room').addEventListener('click', () => {
  roomSelect.value = selectedRoom;
  openers.set(roomDialog, roomSelect);
  updateStayPreview();
  closeDialog(roomDialog);
  $('plan').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
  roomSelect.focus({ preventScroll: true });
});
const dateLabel = value => new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T12:00:00Z`));
form.addEventListener('submit', event => {
  event.preventDefault();
  $('form-error').textContent = '';
  try {
    const stay = calculateStay({ arrival: arrival.value, departure: departure.value, guests: guests.value, roomId: roomSelect.value });
    $('estimate-room').textContent = stay.room.title;
    const lines = [ ['Заезд', dateLabel(stay.arrival)], ['Выезд', dateLabel(stay.departure)], ['Продолжительность', `${stay.nights} ${plural(stay.nights, 'ночь', 'ночи', 'ночей')}`], ['Гости', `${stay.guests} ${plural(stay.guests, 'гость', 'гостя', 'гостей')}`], ['Цена за ночь', money(stay.rate)] ];
    $('estimate-lines').replaceChildren(...lines.map(([key, value]) => { const row = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = key; dd.textContent = value; row.append(dt, dd); return row; }));
    $('estimate-total').textContent = money(stay.total);
    showDialog(estimateDialog, form.querySelector('button[type="submit"]'));
  } catch (error) {
    $('form-error').textContent = error.message;
    $('form-error').focus({ preventScroll: true });
  }
});
$('edit-estimate').addEventListener('click', () => { openers.set(estimateDialog, arrival); closeDialog(estimateDialog); arrival.focus({ preventScroll: true }); });


// The preview is an estimate only; the same validated calculation drives both views.
function updateStayPreview() {
  try {
    const stay = calculateStay({ arrival: arrival.value, departure: departure.value, guests: guests.value, roomId: roomSelect.value });
    $('stay-preview').textContent = `${stay.nights} ${plural(stay.nights, 'ночь', 'ночи', 'ночей')}, ${stay.guests} ${plural(stay.guests, 'гость', 'гостя', 'гостей')}, ${money(stay.total)} за дом`;
  } catch {
    $('stay-preview').textContent = 'Выберите подходящие даты, дом и количество гостей.';
  }
}
form.addEventListener('change', updateStayPreview);
updateStayPreview();

// All three stories remain readable without JavaScript. Tabs enhance the layout only.
const rhythmTabs = [...document.querySelectorAll('[data-rhythm]')];
const rhythmPanels = [...document.querySelectorAll('[data-rhythm-panel]')];
const rhythmPhotos = {
  morning: ['forest.jpg', 'Солнечные лучи сквозь деревья'],
  day: ['lake.jpg', 'Лесной берег озера'],
  evening: ['suite.jpg', 'Уютная комната для вечернего отдыха'],
};
function selectRhythm(key, moveFocus = false) {
  const image = document.querySelector('.rituals > img');
  const [photo, description] = rhythmPhotos[key];
  image.src = './assets/' + photo;
  image.alt = description;
  for (const tab of rhythmTabs) {
    const active = tab.dataset.rhythm === key;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    if (active && moveFocus) tab.focus({ preventScroll: true });
  }
  for (const panel of rhythmPanels) {
    const active = panel.dataset.rhythmPanel === key;
    panel.hidden = !active;
    panel.classList.toggle('is-active', active);
    panel.tabIndex = active ? 0 : -1;
  }
}
for (const [index, tab] of rhythmTabs.entries()) {
  tab.addEventListener('click', () => selectRhythm(tab.dataset.rhythm));
  tab.addEventListener('keydown', event => {
    let next;
    if (event.key === 'ArrowRight') next = (index + 1) % rhythmTabs.length;
    if (event.key === 'ArrowLeft') next = (index + rhythmTabs.length - 1) % rhythmTabs.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = rhythmTabs.length - 1;
    if (next === undefined) return;
    event.preventDefault();
    selectRhythm(rhythmTabs[next].dataset.rhythm, true);
  });
}
document.querySelector('.rhythm-tabs').hidden = false;
selectRhythm('morning');

let progressQueued = false;
function updateReadingProgress() {
  const max = document.documentElement.scrollHeight - innerHeight;
  document.documentElement.style.setProperty('--reading-progress', String(max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0));
  progressQueued = false;
}
function queueReadingProgress() {
  if (progressQueued) return;
  progressQueued = true;
  requestAnimationFrame(updateReadingProgress);
}
addEventListener('scroll', queueReadingProgress, { passive: true });
addEventListener('resize', queueReadingProgress);
updateReadingProgress();

const menuToggle = document.querySelector('.menu-toggle');
const header = document.querySelector('.header');
const navigation = document.getElementById('main-nav');
const narrowHeader = matchMedia('(max-width: 850px)');

function setMenuOpen(open) {
  navigation.classList.toggle('is-open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
}

menuToggle.hidden = false;
menuToggle.addEventListener('click', () => setMenuOpen(menuToggle.getAttribute('aria-expanded') !== 'true'));
navigation.addEventListener('click', event => {
  if (event.target.closest('a')) setMenuOpen(false);
});
document.addEventListener('click', event => {
  if (!header.contains(event.target)) setMenuOpen(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
    setMenuOpen(false);
    menuToggle.focus();
  }
});
narrowHeader.addEventListener('change', () => setMenuOpen(false));

const views = [...document.querySelectorAll('[data-view-picture]')];
const viewNames = { lake: 'У берега озера', trees: 'Среди деревьев', house: 'Лесной дом' };
const viewButtons = [...document.querySelectorAll('[data-view]')];
let requestedView = 'lake';
for (const control of viewButtons) {
  control.addEventListener('click', async () => {
    const key = control.dataset.view;
    requestedView = key;
    if (control.getAttribute('aria-pressed') === 'true') return;
    const picture = views.find(view => view.dataset.viewPicture === key);
    try {
      await picture.querySelector('img').decode();
    } catch {
      if (requestedView === key) $('retreat-caption').textContent = 'Не удалось загрузить фото';
      return;
    }
    if (requestedView !== key) return;
    for (const view of views) {
      const outgoing = view !== picture && view.getAttribute('aria-hidden') === 'false';
      view.toggleAttribute('data-underlay', outgoing);
      view.toggleAttribute('data-entering', view === picture);
      view.setAttribute('aria-hidden', String(view !== picture));
    }
    viewButtons.forEach(item => item.setAttribute('aria-pressed', String(item === control)));
    $('retreat-caption').textContent = viewNames[key];
    for (const stop of chartStops) stop.setAttribute('aria-pressed', String(stop.dataset.stop === key));
  });
}

const chartStops = [...document.querySelectorAll('[data-stop]')];
for (const stop of chartStops) {
  stop.addEventListener('click', () => viewButtons.find(button => button.dataset.view === stop.dataset.stop)?.click());
}

// The field map is schematic. All selection works independently of the canvas.
const chart = document.querySelector('.retreat-chart canvas');
const pen = chart.getContext('2d');
if (pen) {
  pen.fillStyle = '#e4e3c8';
  pen.fillRect(0, 0, 680, 248);
  pen.lineWidth = 1.2;
  pen.strokeStyle = '#9eab86';
  for (let ring = 0; ring < 39; ring++) {
    pen.beginPath();
    for (let x = -4; x <= 684; x += 4) {
      const y = ring * 12 - 105 + 39 * Math.sin(x/105 + ring*.09) + 16 * Math.sin(x/49 - ring*.09);
      if (x === -4) pen.moveTo(x, y); else pen.lineTo(x, y);
    }
    pen.stroke();
  }
  pen.fillStyle = '#91b6a0';
  pen.beginPath(); pen.moveTo(0,56);
  pen.bezierCurveTo(110,34,65,106,136,130); pen.bezierCurveTo(199,151,159,211,250,248);
  pen.lineTo(0,248); pen.closePath(); pen.fill();
  pen.beginPath(); pen.moveTo(129,162); pen.bezierCurveTo(241,201,196,59,353,84);
  pen.bezierCurveTo(431,95,472,171,544,145); pen.strokeStyle='#475d49'; pen.lineWidth=3;
  pen.setLineDash([7,5]); pen.stroke();
}
