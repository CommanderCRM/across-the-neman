import { sideMirrorCalls } from './mirrors.js';
import { onLanguageChange, tr } from './language.js';
import { graphics } from './graphics.js';
import { gpuTimer } from './gpu-time.js';
import { riverPlane } from './terrain.js';
import { version } from '../package.json';
import { $, ren, cam, quality, scale } from './engine.js';
import { activeJob, milk, truckPos, s, v, heading } from './physics.js';
import { period, forecast } from './weather.js';
import { lowFPS } from './pacing.js';

export const labels = {
  period: ['day', 'dusk', 'night'],
  forecast: ['clear', 'snow', 'blizzard', 'fog'],
  view: ['chase', 'offset', 'high', 'cab'],
  quality: ['low', 'high'],
};
const button = $('record');
const badge = $('rec');
const again = $('saveReport');
let timer;
let beginTime;
let drawTime;
let run;
let previous;
let lastFile;
let notice;
let elapsed;
const round = (n) => Math.round(n * 100) / 100;

function updateRecordLabel() {
  button.textContent = run ? tr('Стоп и скачать JSON · F8') : tr('Записать отчёт · F8');
  button.setAttribute('aria-pressed', String(!!run));
}
updateRecordLabel();
onLanguageChange(() => {
  updateRecordLabel();
  if (!run) {
    badge.hidden = true;
  }
});

function environment() {
  const gl = ren.getContext();
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const browser = navigator.userAgent.match(
    /Edg\/\d+|Firefox\/\d+|Chrome\/\d+|Version\/\d+.*Safari/g,
  );
  return {
    browser: browser?.at(-1) ?? null,
    renderer: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
  };
}

function status(text) {
  badge.hidden = false;
  badge.textContent = text;
}

function download() {
  const link = document.createElement('a');
  link.download = lastFile.name;
  link.href = URL.createObjectURL(lastFile.blob);
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

again.onclick = download;

function finish() {
  if (run.settings.at(-1)?.from === run.samples.length) {
    run.settings.pop();
  }
  const times = run.samples.map((row) => row[0]);
  const sorted = times.slice().sort((a, b) => a - b);
  const ms = times.reduce((a, b) => a + b, 0);
  const percentile = (p) => sorted[Math.ceil(p * times.length) - 1];
  const share = (lo, hi) =>
    round((100 * times.reduce((total, t) => total + (t >= lo && t < hi ? t : 0), 0)) / ms);
  run.summary = {
    unskippedLongMs: round(
      run.samples.reduce((sum, row) => sum + (row[0] >= 29 && row[11] === 0 ? row[0] : 0), 0),
    ),
    callbacks: run.samples.reduce((sum, row) => sum + 1 + row[11], 0),
    timeSharePct: {
      under12_5: share(0, 12.5),
      from12_5to21: share(12.5, 21),
      from21to29: share(21, 29),
      from29to38: share(29, 38),
      from38: share(38, Infinity),
    },
    intervals: times.length,
    activeMs: round(ms),
    fps: round((1000 * times.length) / ms),
    low1Fps: times.length >= 100 ? round(lowFPS(times)) : null,
    p50Ms: percentile(0.5),
    p95Ms: percentile(0.95),
    p99Ms: percentile(0.99),
    maxMs: percentile(1),
    over50ms: times.filter((t) => t > 50).length,
    over100ms: times.filter((t) => t > 100).length,
    worstSampleIndex: times.indexOf(percentile(1)),
  };
  lastFile = {
    name: 'Neman-' + version + '-perf-' + run.startedUTC.replace(/[:.]/g, '-') + '.json',
    blob: new Blob([JSON.stringify(run)], { type: 'application/json' }),
  };
  again.hidden = false;
  download();
}

button.onclick = () => {
  clearTimeout(notice);
  previous = undefined;
  if (!run) {
    timer = gpuTimer(ren.getContext());
    elapsed = 0;
    run = {
      schema: 3,
      gpuTimer: timer.available,
      version,
      startedUTC: new Date().toISOString(),
      ...environment(),
      legend: {
        ...labels,
        limit: 'FPS, 0 = uncapped',
        from: 'first zero-based sample index',
        milk: 'true for the GAZ-53 tanker',
        model: 'vehicle name',
        job: 'selected order or free driving',
        s: 'main road station, game metres; branches use junction station, see x and y',
        cpuMs:
          'main thread elapsed from callback entry through draw submission, including driver stalls',
        waitMs:
          'gap from submission to next accepted callback, includes browser, GPU overlap and pacing',
        gpuMs:
          'asynchronous WebGL elapsed time for draw, null when unavailable, invalid or pending',
        skippedRAF: 'callbacks rejected by limiter before next frame',
        sideMirrorCalls:
          'combined draw calls for the two cab mirrors, zero when inactive or reused',
        mirrorCalls: 'draw calls in river reflection, zero when inactive or reused',
        unskippedLongMs:
          'total duration of intervals >=29 ms with no callback rejected by the limiter',
        rafMs:
          'time between consecutive browser callback timestamps including skipped calls, ending at next accepted frame',
        callbackLagMs: 'performance.now at entry minus RAF timestamp, not display latency',
        drawSubmitMs: 'elapsed time submitting draw commands on main thread, included in cpuMs',
        timeSharePct: 'percentage of active time in half-open dtMs bins, lower bound included',
        dtMs: 'interval to next rendered frame, excluding pauses and hidden tab',
      },
      columns: [
        'dtMs',
        's',
        'x',
        'y',
        'kmh',
        'headingRad',
        'drawCalls',
        'triangles',
        'cpuMs',
        'waitMs',
        'gpuMs',
        'skippedRAF',
        'mirrorCalls',
        'callbackLagMs',
        'drawSubmitMs',
        'rafMs',
        'sideMirrorCalls',
      ],
      settings: [],
      samples: [],
    };
    status('● REC 00:00');

    again.hidden = true;
  } else {
    timer.finish();
    if (run.samples.length) {
      finish();
    }
    status(
      run.samples.length ? tr('Отчёт · ') + run.summary.fps + ' FPS' : tr('Нет кадров для отчёта'),
    );
    run = null;
    again.hidden = !lastFile;

    notice = setTimeout(() => (badge.hidden = true), 4000);
  }
  updateRecordLabel();
};

export function breakReport() {
  previous = undefined;
}

function callback(t) {
  if (!previous) {
    return;
  }
  previous.row[15].push(round(t - previous.callback));
  previous.callback = t;
}

export function skipFrame(t) {
  if (!run || !previous || document.hidden) {
    return;
  }
  callback(t);
  previous.row[11]++;
}

export function beginFrame(t) {
  if (!run || document.hidden) {
    return;
  }
  beginTime = performance.now();
  if (previous) {
    previous.row[9] = round(beginTime - previous.end);
    callback(t);
  }
}

export function beginDraw() {
  if (!run || document.hidden) {
    return;
  }
  timer.begin();
  drawTime = performance.now();
}

document.addEventListener('visibilitychange', breakReport);

// The interval ending now belongs to the preceding rendered frame.
// Hold one frame until its duration is known. Discard gaps at pauses.
export function recordFrame(t, limit, view) {
  if (!run || document.hidden) {
    return;
  }
  const end = performance.now();
  const row = [
    0,
    round(s),
    round(truckPos.x),
    round(truckPos.y),
    round(v * 3.6),
    Math.round(heading * 10000) / 10000,
    ren.info.render.calls,
    ren.info.render.triangles,
    round(end - beginTime),
    null,
    null,
    0,
    riverPlane.userData.mirrorCalls,
    round(beginTime - t),
    round(end - drawTime),
    [],
    sideMirrorCalls,
  ];
  timer.end(row);
  const { samples, settings } = run;
  if (previous && t > previous.t) {
    const ms = round(t - previous.t);
    previous.row[0] = ms;
    samples.push(previous.row);
    const seconds = Math.floor(elapsed / 1000);
    elapsed += ms;
    const now = Math.floor(elapsed / 1000);
    if (seconds !== now) {
      status(
        '● REC ' +
          String(Math.floor(now / 60)).padStart(2, '0') +
          ':' +
          String(now % 60).padStart(2, '0'),
      );
    }
  }
  const canvas = ren.domElement;
  const last = settings.at(-1);
  if (
    !previous ||
    last.model !== activeJob.model ||
    last.job !== activeJob.title ||
    last.limit !== limit ||
    last.view !== view ||
    last.mirrors !== graphics.mirrors ||
    last.mirrorRate !== graphics.mirrorRate ||
    last.trafficDensity !== graphics.trafficDensity ||
    last.quality !== quality ||
    last.period !== period ||
    last.forecast !== forecast ||
    last.scale !== scale ||
    last.viewport[0] !== innerWidth ||
    last.viewport[1] !== innerHeight ||
    last.dpr !== devicePixelRatio ||
    last.width !== canvas.width ||
    last.height !== canvas.height ||
    last.far !== cam.far
  ) {
    if (last?.from === samples.length) {
      settings.pop();
    }
    settings.push({
      from: samples.length,
      milk,
      model: activeJob.model,
      job: activeJob.title,
      ...graphics,
      limit,
      view,
      quality,
      period,
      forecast,
      scale,
      far: cam.far,
      width: canvas.width,
      height: canvas.height,
      viewport: [innerWidth, innerHeight],
      dpr: devicePixelRatio,
    });
  }
  previous = { t, end, row, callback: t };
}
