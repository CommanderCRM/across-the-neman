import { onLanguageChange, tr } from './language.js';
import { graphics } from './graphics.js';
import * as T from 'three';
import { $, scene, cam, ren, dome, draw, quality, scale } from './engine.js';
import { heading, truckPos, s, spec, v } from './physics.js';
import { nearest, stops, east, farm } from './network.js';
import { truck } from './vehicles.js';
import { loadKg } from './delivery.js';
import { mailTruck, milkTruck, gazelle, breadTruck } from './vehicle-specs.js';
import { period, forecast } from './weather.js';
import { labels } from './report.js';
import { asphalt, asphaltSide, yard, snow, bank, verge, fields } from './materials.js';
import { riverPlane, flatRiver, ice } from './terrain.js';
import { version } from '../package.json';

const fps = $('fps');
const toggle = $('fpsToggle');
const pick = $('pick');
const bar = $('probe');
const field = $('location');
const marker = $('marker');
const note = $('copyNote');
import { lowFPS } from './pacing.js';

let measuredFPS = null;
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
  measuredFPS = null;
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
  if (paused || document.hidden) {
    resetMeter();
    return;
  }
  if (since === undefined) {
    since = previous = t;
    return;
  }
  if (!fps.hidden) {
    times.push(t - previous);
  }
  previous = t;
  while (times.length > Math.min(600, (limit || 120) * 5)) {
    times.shift();
  }
  frames++;
  if (t - since >= 750) {
    const ms = (t - since) / frames;
    measuredFPS = Number((1000 / ms).toFixed(1));
    frames = 0;
    since = t;
    if (fps.hidden) {
      return;
    }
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
  return ray.intersectObjects(objects, false).find(solid);
}

const vehicles = new Map([
  [mailTruck, 'mb814'],
  [milkTruck, 'gaz53'],
  [gazelle, 'gaz2705'],
  [breadTruck, 'gaz3302'],
]);
function roadId() {
  const { e } = nearest(truckPos);
  if (e.main) {
    return 'main';
  }
  if (stops.some((o) => o.stop === e.b || o.stop === e.a)) {
    return 'yard';
  }
  if (east.includes(e.b)) {
    return 'east';
  }
  if (farm.includes(e.b)) {
    return 'farm';
  }
  return e.street ? 'city' : 'branch';
}
function objectId({ object, point }) {
  for (let node = object; node; node = node.parent) {
    if (node === truck) {
      const local = truck.worldToLocal(point.clone());
      return local.z > spec.collision.halfLength - 0.32 ? 'truck.rear' : 'truck';
    }
    if (node.name === 'road-traffic') {
      return 'traffic.' + (node.userData.model ?? node.userData.kind);
    }
    if (node.userData.tree) {
      return 'tree';
    }
    if (node.userData.block) {
      return 'building';
    }
    if (node.name.includes(' • ')) {
      return 'sign';
    }
  }
  if (object === riverPlane || object === flatRiver) {
    return 'water';
  }
  if (object === ice) {
    return 'ice';
  }
  const m = object.material;
  if (m === asphalt || m === asphaltSide) {
    return 'road';
  }
  if (m === yard) {
    return 'yard';
  }
  if (m === verge || m === bank) {
    return 'shoulder';
  }
  if (m === snow || m === fields || object.userData.lod) {
    return 'ground';
  }
  return 'scene';
}
const round = (n) => Number(n.toFixed(2));
const xyz = (p) => [round(p.x), round(-p.z), round(p.y)];
function report(hit, view) {
  return JSON.stringify({
    ver: version,
    pt: xyz(hit.point),
    obj: objectId(hit),
    truck: [truckPos.x, truckPos.y, truckPos.h].map(round),
    veh: vehicles.get(spec),
    yaw: Number(heading.toFixed(4)),
    spd: Number((Math.abs(v) * 3.6).toFixed(1)),
    loadKg: round(loadKg),
    cam: xyz(cam.position),
    view: labels.view[view],
    road: roadId(),
    roadS: round(s),
    env: labels.period[period] + '/' + labels.forecast[forecast],
    gfx: labels.quality[quality],
    vis: Math.round(cam.far),
    shadow: graphics.shadows,
    aa: graphics.aa,
    res: [ren.domElement.width, ren.domElement.height],
    fps: measuredFPS,
  });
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

export function diagnostics(pause, getView) {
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
    const hit = pointAt(e);
    if (!hit) {
      note.textContent = tr('Нет поверхности · Выберите объект или землю');
      return;
    }
    bar.style.bottom = e.clientY > innerHeight - 115 ? 'auto' : '10px';
    bar.style.top = e.clientY > innerHeight - 115 ? '56px' : 'auto';
    marker.style.left = e.clientX + 'px';
    marker.style.top = e.clientY + 'px';
    field.hidden = marker.hidden = $('copyAgain').hidden = false;
    field.value = report(hit, getView());
    copy();
  });
  window.addEventListener('resize', () => {
    if (picking) {
      clear();
      draw();
    }
  });
}
