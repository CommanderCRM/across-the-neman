import { language, tr } from './language.js';
import { bindPlaces } from './places.js';
import { localMap } from './lanes.js';
import {
  clamp,
  PI,
  dist,
  east,
  farm,
  stops as offices,
  blocks,
  mainRoad,
  branches,
  xy,
  routeAt,
} from './network.js';
import { $ } from './engine.js';
import { activeJob, s, heading, truckPos } from './physics.js';
import { selectTarget, navigate, track, remaining, destination } from './routing.js';

const dial = $('dial').getContext('2d');
const lcd = $('map').getContext('2d');
const atlas = $('atlas');
const ctx = atlas.getContext('2d');
dial.scale(2, 2);
lcd.scale(2, 2);
let big = false;
let zoom = 1;
let scale = 1;
let mx;
let my;
let pins = [];
let labels = [];
let drag = null;
const companies = offices.map((o) => o.company);
const town = $('town');
const place = $('place');
const syncPlace = bindPlaces(town, place);
const metric = (m) =>
  m > 999
    ? (m / 1000).toFixed(1).replace('.', language === 'en' ? '.' : ',') + tr(' км')
    : Math.round(m) + tr(' м');

function plot(g, w, h, large) {
  const k = large ? scale : [0.33, 0.68, 1.3, 2.4][zoom];
  const angle = large ? PI : heading;
  const sn = Math.sin(angle);
  const cs = Math.cos(angle);
  const x = large ? mx : truckPos.x;
  const y = large ? my : truckPos.y;
  const cy = large ? h / 2 : 107;
  const point = (worldX, worldY) => [
    w / 2 + k * ((worldX - x) * cs - (worldY - y) * sn),
    cy - k * ((worldX - x) * sn + (worldY - y) * cs),
  ];
  const uv = (p) => point(p.x, p.y);
  function line(list, color, b) {
    g.beginPath();
    for (const p of list) {
      g.lineTo(...uv(p));
    }
    g.strokeStyle = color;
    g.lineWidth = b;
    g.stroke();
  }
  function drawLabel(t, screenX, screenY, color = '#1f392f', size = 12) {
    g.fillStyle = color;
    g.font = 'bold ' + size + 'px Arial';
    g.textAlign = 'center';
    g.fillText(tr(t), screenX, screenY);
  }
  g.fillStyle = large ? '#dbdfb8' : '#bccd99';
  g.fillRect(0, 0, w, h);
  g.lineJoin = g.lineCap = 'round';
  const riverLine = [];
  const radius = Math.ceil(Math.hypot(w, h) / k / 50) * 50;
  const center = Math.floor(x / 50) * 50;
  for (let i = center - radius; i <= center + radius; i += 50) {
    riverLine.push({ x: i, y: (-375 - 0.525 * i - 7 * Math.sin(i / 110)) / 0.851 });
  }
  line(riverLine, '#84b4c0', k * 335);
  localMap(g, x, y, w, cy, k, angle, large);
  g.fillStyle = '#989c85';
  for (const b of blocks) {
    const [screenX, screenY] = point(b.x0, b.y0);
    if (
      screenX < -120 * k ||
      screenX > w + 120 * k ||
      screenY < -120 * k ||
      screenY > h + 120 * k
    ) {
      continue;
    }
    g.beginPath();
    for (const a of b.p) {
      g.lineTo(...point(...a));
    }
    g.fill();
  }
  for (const [c, r] of [
    ['#838877', 2],
    ['#fff9d6', 0],
  ]) {
    for (const a of [mainRoad, farm, east, ...branches]) {
      line(a, c, Math.max(large ? 4 : 2, k * 7.9) + r);
    }
    for (const o of offices) {
      line([o.a, o.stop], c, k * 12 + r);
    }
  }
  if (track.length > 1) {
    line(track, '#fffada', large ? 8 : 5);
    line(track, large ? '#1f57a0' : '#31543a', large ? 5 : 3);
  }
  if (large && k > 0.6) {
    for (const o of offices) {
      const u = o.depth ? o.depth - 5 : o.a.spur ? 12 : 7;
      const bayStart = xy(o.a, u * o.d, -2.9);
      const bayEnd = xy(o.a, (u + 10) * o.d, -2.9);
      line([bayStart, bayEnd, xy(o.a, (u + 10) * o.d, 2.9), xy(o.a, u * o.d, 2.9)], '#d79016', 2);
    }
  }
  if (large) {
    pins = [];
    labels = [];
    const [xx, yy] = uv(east[843]);
    drawLabel('Lumpėnai', xx, yy - 11, '#35535c', 13);
    const [rx, ry] = uv(east[1200]);
    drawLabel('141', rx, ry + 19, '#674523', 14);
    for (const [n, t] of [
      [956, 'Mikytai'],
      [2120, 'Panemunė'],
      [2680, 'Неман'],
      [3110, 'Гагарина'],
    ]) {
      const [screenX, screenY] = uv(routeAt(n));
      if (n === 956) {
        drawLabel(t, screenX + 26, screenY + 23, '#35535c', 13);
      } else if (k > 0.24 || n === 2120) {
        drawLabel(t, screenX - 54, screenY - 6, '#35535c', 13);
      }
    }
  }
  if (large && k > 0.56) {
    for (const [a, b, text, angle] of [
      [908, -511, 'Гагарина', 0.15],
      [924, -351, 'Баумана', 0.1],
      [696, -258, 'Талаха', 0.03],
      [1006, -314, 'Комсомольская', 1.42],
      [803, -402, 'Гончарова', 1.34],
      [565, -173, 'Мамина-Сибиряка', 1.49],
      [699, -67, 'Карла Либкнехта', 0],
      [954, -141, 'Победы', 0.2],
      [1011, -17, 'Школьная', -1.21],
      [942, 21, 'Студенческая', 0.06],
    ]) {
      const [x, y] = point(a, b);
      g.save();
      g.translate(x, y);
      g.rotate(-angle);
      g.font = 'bold 12px Arial';
      g.textAlign = 'center';
      g.strokeStyle = '#fff9df';
      g.lineWidth = 3;
      g.strokeText(tr(text), 0, 4);
      drawLabel(text, 0, 4, '#474739');
      g.restore();
    }
  }
  for (const [i, o] of offices.entries()) {
    if (o.depth && large && k < 0.15 && destination !== i) {
      pins.push([-1000, -1000]);
      continue;
    }
    const [screenX, screenY] = uv(o.stop);
    if (large && (screenX < -16 || screenX > w + 16 || screenY < -16 || screenY > h + 16)) {
      pins.push([-1000, -1000]);
      continue;
    }
    if (large) {
      pins.push([screenX, screenY]);
    }
    const size = large ? Math.min(16, Math.max(8, 108 * k)) : 6;
    g.fillStyle = i === destination ? '#9c3827' : '#245545';
    g.fillRect(screenX - size, screenY - size * 0.75, size * 2, size * 1.5);
    g.strokeStyle = '#fff9da';
    g.lineWidth = large ? 2 : 1;
    g.beginPath();
    if (o.icon) {
      drawLabel(o.icon, screenX, screenY + size * 0.33, 'white', size);
    } else {
      g.moveTo(screenX - size * 0.85, screenY - size * 0.53);
      g.lineTo(screenX, screenY + size * 0.12);
      g.lineTo(screenX + size * 0.85, screenY - size * 0.53);
      g.stroke();
    }
    const focus = offices[destination]?.name === 'Pagėgiai' ? destination : activeJob.itinerary[0];
    if (
      large &&
      (k > 0.8 ||
        (o.depth && k >= 0.34) ||
        i === destination ||
        i === focus ||
        o.key === 'postRU' ||
        o.key === 'plant')
    ) {
      if (w < 640 && k >= 0.34 && o.name === 'Советск') {
        const tx = clamp(screenX, 57, w - 57);
        const below = o.key === 'store' ? screenY + 42 < h : screenY < 42;
        const ty = screenY + (below ? 30 : -30);
        labels.push([tx, ty, i, 55, 12]);
        g.fillStyle = '#fffae7';
        g.fillRect(tx - 54, ty - 10, 108, 20);
        drawLabel(o.company, tx, ty + 4);
        continue;
      }
      let tx = clamp(screenX + (screenX > w / 2 ? -92 : 92), 77, w - 77);
      if (w < 640 && o.key === 'plant') {
        tx = w - 80;
      }
      if (o.key === 'market') {
        tx = clamp(screenX + 110, 77, w - 77);
      }
      if (o.key === 'print' && screenX + 156 < w) {
        tx = screenX + 80;
      }
      if (w < 640 && i === focus) {
        tx = 80;
      }
      const ty = clamp(
        screenY -
          (o.key === 'bakery'
            ? -43
            : o.key === 'grocer'
              ? 65
              : o.key === 'postRU'
                ? 0
                : o.key === 'print'
                  ? 65
                  : 38),
        22,
        h - 22,
      );
      labels.push([tx, ty, i]);
      const dx = tx - screenX;
      const dy = ty - screenY;
      if (Math.hypot(dx, dy) > 20) {
        const cut = size / Math.hypot(dx, dy);
        g.beginPath();
        g.moveTo(screenX + dx * cut, screenY + dy * cut);
        g.lineTo(tx, ty);
        g.strokeStyle = '#646f64';
        g.lineWidth = 1.25;
        g.stroke();
      }
      g.fillStyle = '#fffae7';
      g.fillRect(tx - 71, ty - 20, 142, 40);
      drawLabel(o.name, tx, ty - 4, '#132f52', 15);
      drawLabel(companies[i], tx, ty + 12);
    }
  }
  const [X, Y] = uv(truckPos);
  g.save();
  g.translate(X, Y);
  g.rotate(heading - angle);
  g.fillStyle = '#bc4023';
  g.strokeStyle = 'white';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(0, -12);
  g.lineTo(-7, 8);
  g.lineTo(0, 4);
  g.lineTo(7, 8);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();
  if (large) {
    if (w > 580) {
      g.fillStyle = '#fffbe6';
      g.fillRect(w - 226, h - 35, 219, 26);
      g.fillStyle = '#999b88';
      g.fillRect(w - 216, h - 24, 21, 4);
      drawLabel('Без проезда грузовика', w - 98, h - 18, '#3e453c', 12);
    }
    const len = 10 ** Math.floor(Math.log10(120 / k));
    g.fillStyle = '#fffbe6';
    g.fillRect(8, h - 43, Math.max(88, len * k + 16), 34);
    g.fillStyle = '#1b332f';
    g.fillRect(16, h - 18, len * k, 3);
    drawLabel(metric(len), 46, h - 26);
    drawLabel('↑ С', w - 29, 29, '#253935', 16);
  } else {
    const info =
      destination < 0
        ? tr('Свободная езда')
        : tr(
            offices[destination].depth ? offices[destination].company : offices[destination].name,
          ) +
          (offices[destination].key === 'farm'
            ? tr(' · ūkis')
            : offices[destination].key === 'postLT'
              ? tr(' · paštas')
              : '') +
          ' · ' +
          metric(remaining);
    g.fillStyle = '#20372e';
    g.fillRect(0, 0, w, 22);
    drawLabel(info, w / 2, 16, '#e6eea9', 14);
    $('map').setAttribute('aria-label', info);
  }
}

function gpsScreen() {
  navigate();
  plot(lcd, 225, 162, false);
  $('country').textContent = s < 2715 ? 'LT' : 'RU';
}

function refresh() {
  if (!big) {
    return;
  }
  const w = atlas.clientWidth;
  const h = atlas.clientHeight;
  atlas.width = w * 2;
  atlas.height = h * 2;
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  plot(ctx, w, h, true);
  $('summary').textContent =
    destination < 0
      ? tr('Маршрут снят')
      : tr(offices[destination].name) +
        ' · ' +
        tr(companies[destination]) +
        ' · ' +
        metric(remaining);
  $('cancelRoute').disabled = destination < 0;
}

function fit() {
  mx = -2270;
  my = -1220;
  scale = Math.max(
    0.025,
    Math.min((atlas.clientWidth - 65) / 7900, (atlas.clientHeight - 85) / 2750),
  );
  refresh();
}

let pauseMenu;

function bindMap(pause) {
  pauseMenu = pause;
}

function cityMap() {
  mx = 570;
  my = -306;
  scale = Math.min((atlas.clientWidth - 24) / 2130, (atlas.clientHeight - 32) / 1060);
  refresh();
}
$('cityMap').onclick = cityMap;
function fitDestination() {
  if (
    truckPos.x > -490 &&
    truckPos.y > -900 &&
    (destination < 0 || offices[destination]?.name === 'Советск')
  ) {
    cityMap();
  } else {
    fit();
  }
}
function toggleMap() {
  big = !big;
  $('sheet').hidden = !big;
  pauseMenu(big);
  if (big) {
    navigate();
    syncPlace(destination < 0 ? activeJob.itinerary[0] : destination);
    fitDestination();
  }
}

function adjust(f, x = atlas.clientWidth / 2, y = atlas.clientHeight / 2) {
  const old = scale;
  scale = clamp(scale * f, 0.035, 7);
  mx += (x - atlas.clientWidth / 2) * (1 / scale - 1 / old);
  my -= (y - atlas.clientHeight / 2) * (1 / scale - 1 / old);
  refresh();
}

atlas.onwheel = (e) => {
  e.preventDefault();
  adjust(e.deltaY < 0 ? 1.32 : 1 / 1.32, e.offsetX, e.offsetY);
};
atlas.onpointerdown = (e) => {
  atlas.setPointerCapture(e.pointerId);
  drag = [e.offsetX, e.offsetY, mx, my];
};
atlas.onpointermove = (e) => {
  if (!drag) {
    return;
  }
  mx = drag[2] + (e.offsetX - drag[0]) / scale;
  my = drag[3] - (e.offsetY - drag[1]) / scale;
  refresh();
};
atlas.onpointerup = (e) => {
  if (drag && dist(e.offsetX - drag[0], e.offsetY - drag[1]) < 6) {
    let i = -1;
    let radius = 20;
    pins.forEach(([x, y], j) => {
      const r = dist(e.offsetX - x, e.offsetY - y);
      if (r < radius) {
        i = j;
        radius = r;
      }
    });
    if (i < 0) {
      i =
        labels.find(
          ([x, y, , halfWidth = 72, halfHeight = 21]) =>
            Math.abs(e.offsetX - x) < halfWidth && Math.abs(e.offsetY - y) < halfHeight,
        )?.[2] ?? -1;
    }
    if (i >= 0) {
      syncPlace(i);
      selectTarget(i);
      refresh();
    }
  }
  drag = null;
};
atlas.onpointercancel = () => (drag = null);
$('plan').onclick = () => {
  selectTarget(Number(place.value));
  fitDestination();
};
$('cancelRoute').onclick = () => {
  selectTarget(-1);
  refresh();
};
$('fit').onclick = fit;
$('locate').onclick = () => {
  mx = truckPos.x;
  my = truckPos.y;
  scale = 2;
  refresh();
};
$('in').onclick = () => adjust(1.6);
$('out').onclick = () => adjust(0.625);
$('back').onclick = $('overview').onclick = $('map').onclick = toggleMap;
$('plus').onclick = () => (zoom = Math.min(3, zoom + 1));
$('minus').onclick = () => (zoom = Math.max(0, zoom - 1));
addEventListener('resize', refresh);
export { dial, bindMap, gpsScreen, toggleMap, big };
