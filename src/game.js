import { onLanguageChange, tr } from './language.js';
import { bindPlaces } from './places.js';
import { orders, fleet, freeDrive } from './orders.js';
import { graphics } from './graphics.js';
import { pacer, controller } from './pacing.js';
import { diagnostics, picking, meter } from './diagnostics.js';
import { visibility } from './detail.js';
import { clamp, pos, xy, nearest, stops } from './network.js';
import {
  $,
  scene,
  cam,
  shadows,
  resolution,
  dome,
  quality,
  horizon,
  draw,
  warmDraw,
} from './engine.js';
import { flush } from './shared.js';
import { riverPlane, ice, flatRiver, waveMap } from './terrain.js';
import { finish } from './vegetation.js';
import { showVehicle, axles, truck, cars, lamp, body, under } from './vehicles.js';
import { atmosphere, weather, winterScene } from './weather.js';
import {
  activeJob,
  vehicle,
  baseLength,
  spec,
  s,
  v,
  steer,
  heading,
  travel,
  lean,
  truckPos,
  resetPosition,
  drive,
} from './physics.js';
import { selectTarget } from './routing.js';
import { bindMap, gpsScreen, toggleMap, big } from './map.js';
import { cockpit } from './cab.js';
import { invalidateMirrors } from './mirrors.js';
import { speedometer } from './instruments.js';
import { enableAudio, pauseAudio, resetAudio, transmission } from './audio.js';
import { interact, status, resetLoad } from './delivery.js';
import { camera } from './camera.js';
import './terrain.js';
import './streets.js';
import './city-yards.js';
import './dairy.js';
import './border.js';
import { startStream, updateStream, visibilityPass } from './stream.js';
import { upgrade } from './resources.js';
import { recordFrame, breakReport, skipFrame, beginFrame, beginDraw } from './report.js';

let keys = {};
let time = 0;
let view = 0;
let paused = false;
let elapsed = 0;

function reset() {
  invalidateMirrors();
  resetAudio();
  resetLoad();
  time = 0;
  resetPosition();
  selectTarget(activeJob.itinerary[1] ?? -1);
  cars.forEach((c, i) => (c.s = 830 + i * 820));
}

$('action').onclick = () => interact(time, paused);
bindMap((open) => {
  panel(false);
  paused = open;
  pauseAudio(paused);
});
finish();
flush();

function panel(show) {
  breakReport();
  due = pacer();
  paused = show;
  pauseAudio(paused);
  $('panel').hidden = !show;
  if (!show) {
    $('video').open = false;
  }
  keys = {};
  last = performance.now();
}

$('menu').onclick = () => panel(!paused);
$('close').onclick = () => panel(false);
$('camera').onclick = () => {
  view = (view + 1) % 4;
  panel(false);
};
$('restart').onclick = () => {
  reset();
  panel(false);
};
diagnostics((active) => {
  panel(false);
  paused = active;
  pauseAudio(active);
});
winterScene();
reset();
const jobs = $('jobs');
const truckChoice = $('freeTruck');
const syncStart = bindPlaces($('freeTown'), $('freePlace'));

function dispatch(initial = false) {
  if (big || picking || jobs.open) {
    return;
  }
  panel(true);
  $('panel').hidden = true;
  jobs.classList.toggle('initial', initial);
  if (!activeJob.freight) {
    truckChoice.value = activeJob.model;
    syncStart(activeJob.itinerary[0]);
  }
  jobs.showModal();
  if (activeJob.freight) {
    syncOrder(orders.indexOf(activeJob));
  }
  $(activeJob.freight ? 'orderStart' : 'freeStart').focus();
}

$('dispatch').onclick = $('orders').onclick = () => dispatch();

function resumeJob() {
  jobs.close();
  panel(false);
}

jobs.oncancel = (e) => {
  e.preventDefault();
  if (!jobs.classList.contains('initial')) {
    resumeJob();
  }
};
$('dismiss').onclick = resumeJob;
function routeLabels() {
  $('routeName').textContent = tr(activeJob.route);
  $('mapJob').textContent = tr(activeJob.title);
}
function begin(job) {
  vehicle(job);
  showVehicle(spec);
  routeLabels();
  reset();
  enableAudio();
  resumeJob();
}
const fields = [$('orderTruck'), $('orderFrom'), $('orderTo'), $('orderGoods')];
function syncOrder(index) {
  for (const field of fields) {
    field.selectedIndex = index;
  }
  const job = orders[index];
  $('orderNote').textContent = tr(job.note);
}
function orderLabels() {
  const selected = fields[0].selectedIndex;
  const model = truckChoice.value;
  truckChoice.replaceChildren(...Array.from(fleet.keys(), (key) => new Option(tr(key), key)));
  if (model) {
    truckChoice.value = model;
  }
  for (const [index, job] of orders.entries()) {
    const start = stops[job.itinerary[0]];
    const values = [
      tr(job.model),
      tr(start.name) + ' · ' + tr(start.company),
      tr(job.to),
      tr(job.goods),
    ];
    fields.forEach((field, i) => {
      field.options[index] = new Option(values[i], index);
    });
  }
  syncOrder(Math.max(0, selected));
}
for (const field of fields) {
  field.onchange = () => syncOrder(field.selectedIndex);
}
orderLabels();
routeLabels();
onLanguageChange(() => {
  orderLabels();
  routeLabels();
  capLabel();
  $('msg').textContent = status(time);
  gpsScreen();
  speedometer(Math.abs(v) * 3.6, travel);
});
$('orderStart').onclick = () => begin(orders[fields[0].selectedIndex]);
$('freeStart').onclick = () =>
  begin(freeDrive(truckChoice.value, stops[Number($('freePlace').value)].key));

function press(k) {
  if (jobs.open) {
    return;
  }
  if (k === 'F2') {
    dispatch();
    return;
  }
  if (big) {
    if (k === 'KeyM' || k === 'Escape') {
      toggleMap();
    }
    return;
  }
  if (k === 'F4' || (picking && k === 'Escape')) {
    $('pick').click();
    return;
  }
  if (picking) {
    return;
  }
  if (k === 'F8') {
    $('record').click();
    return;
  }
  if (k === 'F3') {
    $('fpsToggle').click();
    return;
  }
  if (k === 'Escape') {
    panel(!paused);
    return;
  }
  if (paused) {
    return;
  }
  keys[k] = true;
  if (k === 'KeyN') {
    $('motor').click();
  }
  if (k === 'KeyT') {
    $('period').click();
  }
  if (k === 'KeyF') {
    $('snow').click();
  }
  if (k === 'KeyV') {
    view = view === 3 ? 0 : 3;
  }
  if (k === 'KeyR') {
    reset();
  }
  if (k === 'KeyC') {
    view = (view + 1) % 4;
  }
  if (k === 'KeyM') {
    toggleMap();
  }
  if (k === 'KeyE') {
    interact(time, paused);
  }
}

onkeydown = (e) => {
  if (
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    (e.target?.tagName === 'SELECT' && e.code !== 'Escape' && e.code !== 'KeyM')
  ) {
    return;
  }
  if (e.code === 'F2' || e.code === 'F3' || e.code === 'F4' || e.code === 'F8') {
    e.preventDefault();
  }
  if (!e.repeat) {
    press(e.code);
  }
};
onkeyup = (e) => (keys[e.code] = false);
onblur = () => (keys = {});
document.querySelectorAll('[data-k]').forEach((b) => {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    press(b.dataset.k);
  };
  b.onlostpointercapture = () => (keys[b.dataset.k] = false);
});
document
  .querySelectorAll('button')
  .forEach((b) => b.onclick && b.addEventListener('click', () => b.blur()));
const caps = [60, 120, 0, 30];
let limit = 60;
let due = pacer();
let adapt = controller();

function capLabel() {
  $('limit').textContent = tr('Лимит · ') + (limit ? limit + ' FPS' : tr('без ограничений'));
}
function syncCap() {
  capLabel();
  due = pacer();
  adapt = controller();
}

try {
  const saved = localStorage.getItem('neman.limit');
  if (saved !== null && caps.includes(+saved)) {
    limit = +saved;
  }
} catch {
  /* Storage may be disabled for file URLs. */
}
syncCap();
$('limit').onclick = () => {
  limit = caps[(caps.indexOf(limit) + 1) % caps.length];
  syncCap();
  try {
    localStorage.setItem('neman.limit', limit);
  } catch {
    /* Storage may be disabled for file URLs. */
  }
};
document.addEventListener('visibilitychange', () => {
  last = performance.now();
  due = pacer();
});
let last = performance.now();
let preview = false;

function changed() {
  adapt = controller();
  preview = paused;
}

$('video').addEventListener('change', changed);
$('quality').addEventListener('click', changed);
$('standard').addEventListener('click', changed);
window.addEventListener('resize', () => {
  if (!$('panel').hidden) {
    preview = true;
  }
});

function applyView(p, dt) {
  under.visible = graphics.contact;
  riverPlane.visible = ice.visible && graphics.water;
  flatRiver.visible = ice.visible && !graphics.water;
  shadows(p, elapsed);
  const level =
    graphics.resolution === 'auto'
      ? adapt(dt, limit)
      : Math.min(2, (100 - Number(graphics.resolution)) / 10);
  resolution(level);
  const far = visibility(scene.fog.density, quality);
  horizon(far);
  visibilityPass(p, far, level);
}

function frame(t) {
  if (!paused && !due(t, limit)) {
    skipFrame(t);
    requestAnimationFrame(frame);
    return;
  }
  if (!paused) {
    beginFrame(t);
  }
  const dt = clamp((t - last) / 1000, 0, 0.1);
  const frameTime = (t - last) / 1000;
  last = t;
  if (paused) {
    meter(t, true);
    if (preview) {
      preview = false;
      applyView(truckPos, 0);
      draw();
      if (view === 3) {
        cockpit(elapsed);
      }
    }
    requestAnimationFrame(frame);
    return;
  }
  preview = false;
  const gas = keys.KeyW || keys.ArrowUp;
  const reverse = keys.KeyS || keys.ArrowDown;
  const brake = keys.Space;
  const turn = +!!(keys.KeyD || keys.ArrowRight) - +!!(keys.KeyA || keys.ArrowLeft);
  time += dt;
  for (const c of cars) {
    c.s -= dt * 12;
    const a = pos(c.s, -2);
    c.a.position.set(a.x, a.h, -a.y);
    c.a.rotation.y = -a.t;
    c.a.visible = c.s > 0 && c.s < 3870;
  }
  drive(dt, turn, gas, reverse, brake, axles);
  updateStream(truckPos);
  const p = truckPos;
  const msg = status(time);
  const fn = xy({ ...p, t: heading }, 0, 2.4);
  const bk = xy({ ...p, t: heading }, 0, -2.4);
  const pitch = Math.atan((nearest(fn).h - nearest(bk).h) / 4.8);
  truck.position.set(p.x, p.h, -p.y);
  truck.rotation.order = 'YXZ';
  truck.rotation.y = -heading;
  truck.rotation.x = pitch;
  body.rotation.z = lean;
  lamp.color.set(brake || !v || reverse ? 0xff2a16 : 0xa42218);
  for (const { pivot, d, front } of axles) {
    if (front) {
      pivot.rotation.y = -Math.atan2(
        baseLength * Math.tan(steer),
        baseLength - d * spec.halfTrack * Math.tan(steer),
      );
    }
  }
  transmission(dt, gas, reverse, brake, time, view === 3, pitch);
  truck.visible = view !== 3;
  $('cab').hidden = view !== 3;
  document.body.classList.toggle('inside', view === 3);
  camera(cam, view, p, pitch, Number(!!keys.KeyX) - Number(!!keys.KeyZ), dt);
  atmosphere(p, heading, s, elapsed);
  dome.position.copy(cam.position);
  elapsed += dt;
  weather.material.uniforms.clock.value = elapsed;
  ice.visible = s > 1960 && s < 3340;
  waveMap.offset.x = elapsed * 0.004;
  riverPlane.material.uniforms.time.value = elapsed * 0.58;
  gpsScreen();
  speedometer(Math.abs(v) * 3.6, travel);
  if ($('msg').textContent !== msg) {
    $('msg').textContent = msg;
  }

  applyView(p, frameTime);
  riverPlane.userData.clock = elapsed;
  riverPlane.userData.mirrorCalls = 0;
  beginDraw();
  draw();
  if (view === 3) {
    cockpit(elapsed);
  } else {
    invalidateMirrors();
  }
  recordFrame(t, limit, view);
  meter(t, false, limit);
  requestAnimationFrame(frame);
}

// Pre-render an actual bridge view into a small offscreen target. This
// exercises Water's nested mirror pass as well as the ice and water shaders.
function prepareRiver() {
  scene.updateMatrixWorld(true);
  scene.traverse((m) => {
    if (m.isPoints || m.isSprite) {
      m.layers.set(1);
      return;
    }
    if (!m.isMesh || m === dome || m === riverPlane) {
      return;
    }
    if (!m.geometry.boundingSphere) {
      m.geometry.computeBoundingSphere();
    }
    const size = m.geometry.boundingSphere.radius * m.matrixWorld.getMaxScaleOnAxis();
    if (size < 3 || m.isInstancedMesh || m.material.transparent) {
      m.layers.set(1);
    }
  });
  const a = pos(2590, 22);
  const b = pos(2650, 0);
  cam.position.set(a.x, a.h + 7, -a.y);
  cam.lookAt(b.x, 1.75, -b.y);
  dome.position.copy(cam.position);
  horizon(600);
  shadows(a, 0);
  riverPlane.userData.clock = 0;
  riverPlane.visible = ice.visible = true;
  flatRiver.visible = false;
  warmDraw();
  // The dispatcher backdrop renders another frame before the test harness loads.
  if (__TEST__) {
    riverPlane.userData.warmCalls = riverPlane.userData.mirrorCalls;
  }
  riverPlane.visible = ice.visible = false;
}

export async function start() {
  prepareRiver();
  await startStream(scene, truckPos);
  last = performance.now();
  frame(last);
  dispatch(true);
  $('loading').remove();
  setTimeout(upgrade, 350);
}
