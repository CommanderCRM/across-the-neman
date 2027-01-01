import { onLanguageChange, tr } from './language.js';
import { graphics } from './graphics.js';
import * as T from 'three';
import { $, scene, cam, ren, dome, draw, quality, scale } from './engine.js';
import { heading, truckPos, s } from './physics.js';
import { near } from './network.js';
import { version } from '../package.json';

const fps = $('fps');
const toggle = $('fpsToggle');
const pick = $('pick');
const bar = $('probe');
const field = $('location');
const marker = $('marker');
const note = $('copyNote');
import { lowFPS } from './pacing.js';

let since;
let previous;
let frames = 0;
let generation = 0;
const times = [];
export let picking = false;

function resetMeter() {
  since = previous = undefined;
  frames = times.length = 0;
}

function enable(on) {
  fps.hidden = !on;
  toggle.textContent = tr('Счётчик FPS · ') + (on ? tr('вкл') : tr('выкл')) + '　F3';
  toggle.setAttribute('aria-pressed', String(on));
  fps.textContent = '— FPS';
  resetMeter();
}

try {
  enable(localStorage.getItem('neman.fps') === '1');
} catch {
  enable(false);
}
onLanguageChange(() => {
  enable(!fps.hidden);
  pick.textContent = tr('⌖ Точка');
});
pick.textContent = tr('⌖ Точка');
toggle.onclick = () => {
  enable(fps.hidden);
  try {
    localStorage.setItem('neman.fps', fps.hidden ? '0' : '1');
  } catch {
    /* Storage may be disabled for file URLs. */
  }
};
document.addEventListener('visibilitychange', resetMeter);

export function meter(t, paused, limit) {
  if (fps.hidden) {
    return;
  }
  if (paused || document.hidden) {
    resetMeter();
    return;
  }
  if (since === undefined) {
    since = previous = t;
    return;
  }
  times.push(t - previous);
  previous = t;
  while (times.length > Math.min(600, (limit || 120) * 5)) {
    times.shift();
  }
  frames++;
  if (t - since >= 750) {
    const ms = (t - since) / frames;
    const { calls, triangles } = ren.info.render;
    fps.textContent = [
      (1000 / ms).toFixed(1) + ' FPS · ' + ms.toFixed(1) + tr(' мс'),
      '1% low ' +
        (times.length >= 100 ? lowFPS(times).toFixed(1) : '—') +
        ' · ' +
        Math.round(scale * 100) +
        '%',
      calls + tr(' выз. · ') + Math.round(triangles / 1000) + tr(' тыс. тр.'),
      ren.domElement.width +
        '×' +
        ren.domElement.height +
        ' · ' +
        (graphics.aa === 'off' ? tr('без AA') : graphics.aa),
    ].join('\n');
    frames = 0;
    since = t;
  }
}

// A click is the only time we visit geometry. Ignore sky, particles, invisible
// groups, light halos and the truck's transparent ground shadow.
const ray = new T.Raycaster();
const pixel = document.createElement('canvas');
ray.layers.enable(1);
pixel.width = pixel.height = 1;
const ctx = pixel.getContext('2d', { willReadFrequently: true });

function solid(hit) {
  const m = hit.object.material;
  if (!m.alphaTest || !m.map?.image || !hit.uv) {
    return true;
  }
  const uv = m.map.transformUv(hit.uv.clone());
  const img = m.map.image;
  ctx.clearRect(0, 0, 1, 1);
  ctx.drawImage(img, Math.floor(uv.x * img.width), Math.floor(uv.y * img.height), 1, 1, 0, 0, 1, 1);
  return ctx.getImageData(0, 0, 1, 1).data[3] >= 255 * m.alphaTest;
}

function pointAt(e) {
  const rect = ren.domElement.getBoundingClientRect();
  const u = (e.clientX - rect.left) / rect.width;
  const v = (e.clientY - rect.top) / rect.height;
  ray.setFromCamera(new T.Vector2(2 * u - 1, 1 - 2 * v), cam);
  ray.far = cam.far;
  const objects = [];
  scene.traverseVisible((o) => {
    if (o.isMesh && o !== dome && o.material.visible && o.material.depthWrite) {
      objects.push(o);
    }
  });
  return ray.intersectObjects(objects, false).find(solid)?.point;
}

const fmt = (n) => n.toFixed(2);

function report(p) {
  const [road] = near(p.x, -p.z);
  const coords = (x, y, h) => 'x=' + fmt(x) + ' y=' + fmt(y) + ' h=' + fmt(h);
  const mode = ['period', 'snow'].map((id) => $(id).textContent.split('　')[0]).join(' · ');
  return [
    tr('Неман ') + version,
    tr('Точка ') + coords(p.x, -p.z, p.y),
    road ? 's≈' + road.s : tr('вне трассы'),
    tr('Грузовик ') +
      coords(truckPos.x, truckPos.y, truckPos.h) +
      ' s=' +
      fmt(s) +
      ' heading=' +
      heading.toFixed(4),
    tr('Камера ') + coords(cam.position.x, -cam.position.z, cam.position.y),
    mode,
    quality ? tr('высокая') : tr('лёгкая'),
    tr('дальность ') + Math.round(cam.far) + tr(' м'),
    fps.hidden ? '' : fps.textContent.replaceAll('\n', ' · '),
  ]
    .filter(Boolean)
    .join(' | ');
}

function clear() {
  generation++;
  field.hidden = marker.hidden = $('copyAgain').hidden = true;
  field.value = '';
  note.textContent = tr('Пауза · Нажмите на объект, чтобы скопировать координаты');
}

async function copy() {
  const id = ++generation;
  let ok = false;
  try {
    await navigator.clipboard.writeText(field.value);
    ok = true;
  } catch {
    if (id !== generation) {
      return;
    }
    field.focus();
    field.select();
    field.scrollLeft = 0;
    try {
      ok = document.execCommand('copy');
    } catch {
      /* The manual copy field remains available. */
    }
  }
  if (id !== generation) {
    return;
  }
  note.textContent = ok
    ? tr('Скопировано · Можно выбрать другую точку')
    : tr('Выделено · Нажмите Ctrl+C или ⌘C');
  if (ok) {
    field.blur();
  }
}

export function diagnostics(pause) {
  pick.onclick = () => {
    picking = !picking;
    document.body.classList.toggle('picking', picking);
    pick.setAttribute('aria-pressed', String(picking));
    pick.textContent = picking ? tr('Закрыть · Esc') : tr('⌖ Точка');
    bar.hidden = !picking;
    bar.style.top = 'auto';
    bar.style.bottom = '10px';
    clear();
    pause(picking);
    if (picking) {
      draw();
    }
  };
  $('copyAgain').onclick = copy;
  field.onclick = () => field.select();
  ren.domElement.addEventListener('click', (e) => {
    if (!picking) {
      return;
    }
    clear();
    const p = pointAt(e);
    if (!p) {
      note.textContent = tr('Нет поверхности · Выберите объект или землю');
      return;
    }
    bar.style.bottom = e.clientY > innerHeight - 115 ? 'auto' : '10px';
    bar.style.top = e.clientY > innerHeight - 115 ? '56px' : 'auto';
    marker.style.left = e.clientX + 'px';
    marker.style.top = e.clientY + 'px';
    field.hidden = marker.hidden = $('copyAgain').hidden = false;
    field.value = report(p);
    copy();
  });
  window.addEventListener('resize', () => {
    if (picking) {
      clear();
      draw();
    }
  });
}
