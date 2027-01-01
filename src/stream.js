import { streaming } from './world-config.js';
import { detailList, updateDetail } from './detail.js';
import { request, manifest, warn } from './resources.js';
import { mount, dispose } from './district.js';

// Distances to the closest point of a square, in local game metres.
const { initialRadius, prefetchRadius, releaseRadius } = streaming;
const active = new Map();
const failed = new Map();
let world;
let current;
let busy = false;
let lastX = Infinity;
let lastY = Infinity;

function distance(zone) {
  const dx = Math.max(zone.x - current.x, 0, current.x - zone.x - zone.size);
  const dy = Math.max(zone.y - current.y, 0, current.y - zone.y - zone.size);
  return Math.hypot(dx, dy);
}

function wanted(radius) {
  return manifest.regions
    .filter(
      (region) =>
        distance(region) <= radius &&
        !active.has(region.id) &&
        !(failed.get(region.id) > performance.now()),
    )
    .sort((a, b) => distance(a) - distance(b));
}

async function load(zone) {
  const pack = await request(zone.id);
  if (distance(zone) > releaseRadius || active.has(zone.id)) {
    return;
  }
  const root = mount(pack);
  root.name = zone.id;
  world.add(root);
  active.set(zone.id, { root, zone, entries: detailList(root) });
  lodX = Infinity;
  failed.delete(zone.id);
}

export async function startStream(scene, position) {
  world = scene;
  current = position;
  for (const zone of wanted(initialRadius)) {
    await load(zone);
  }
}

async function pump() {
  if (busy) {
    return;
  }
  busy = true;
  try {
    for (let zone; (zone = wanted(prefetchRadius)[0]);) {
      try {
        await load(zone);
      } catch (error) {
        failed.set(zone.id, performance.now() + streaming.retryMs);
        warn(error);
      }
      await new Promise((resolve) => setTimeout(resolve, streaming.yieldMs));
    }
  } finally {
    busy = false;
  }
}

export function updateStream(position) {
  current = position;
  if (
    Math.hypot(position.x - lastX, position.y - lastY) < streaming.updateDistance &&
    !failed.size
  ) {
    return;
  }
  lastX = position.x;
  lastY = position.y;
  for (const [id, { root, zone }] of active) {
    if (distance(zone) > releaseRadius) {
      active.delete(id);
      dispose(root);
    }
  }
  pump();
}

let lodX = Infinity;
let lodY = Infinity;
let lodFar = 0;
let lodLevel = -1;

export function visibilityPass(position, far, level) {
  if (
    level === lodLevel &&
    Math.hypot(position.x - lodX, position.y - lodY) < streaming.lodDistance &&
    Math.abs(far - lodFar) < streaming.lodRangeChange
  ) {
    return;
  }
  lodX = position.x;
  lodY = position.y;
  lodFar = far;
  lodLevel = level;
  for (const { root, zone, entries } of active.values()) {
    root.visible = distance(zone) < far + streaming.visibilityMargin;
    if (root.visible) {
      updateDetail(entries, position, far, level);
    }
  }
}

export function snapshot() {
  return {
    ids: Array.from(active.keys()),
    busy,
    failed: failed.size,
    total: manifest.regions.length,
  };
}
