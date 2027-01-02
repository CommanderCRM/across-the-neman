import { onLanguageChange, tr } from './language.js';
import { $ } from './engine.js';
import { request } from './resources.js';
import { spec, v, milk, tyres, joints, yard, loaded, shoulder, impactSpeed } from './physics.js';
import { zmz4026, diesel, petrol, drivetrain, updateDrive } from './drivetrain.js';
import { trafficMixer } from './passing.js';
import { surface } from './grip.js';
import { soundscape } from './soundscape.js';

let paused = false;
let enabled = true;
let ctx;
let master;
let passing;
export function passingAudio(nearby, truck, inside) {
  if (enabled && ctx && !document.hidden) {
    passing ??= trafficMixer(ctx, master);
    passing(nearby, truck, inside);
  }
}
let mix;
let state = drivetrain(diesel);
let pending;
const samples = new Map();
export let rpm = state.rpm;
export let gear = 1;
const button = $('motor');
const preference = 'neman.vehicleSound';
try {
  enabled = localStorage.getItem(preference) !== 'off';
} catch {
  /* Storage is optional on file URLs. */
}

let retry = false;
onLanguageChange(label);
function label() {
  button.textContent = retry
    ? tr('Звук · повторить　 N')
    : tr('Звук · ') + (enabled ? tr('вкл') : tr('выкл')) + '　 N';
  button.setAttribute('aria-pressed', String(enabled));
}
function mute() {
  if (master) {
    master.gain.setTargetAtTime(
      enabled && !paused && !document.hidden ? 0.78 : 0,
      ctx.currentTime,
      0.022,
    );
  }
}
export function pauseAudio(value) {
  paused = value;
  mute();
}
export function resetAudio() {
  state = drivetrain(spec.family === 'gazelle' ? zmz4026 : milk ? petrol : diesel);
  rpm = state.rpm;
  gear = 1;
  passing?.([]);
  mix?.dispose();
  mix = undefined;
  if (enabled && ctx) {
    loadVehicle();
  }
}
async function clip(id) {
  if (!samples.has(id)) {
    const decoded = request(id).then((raw) =>
      ctx.decodeAudioData(Uint8Array.from(atob(raw), (c) => c.charCodeAt(0)).buffer),
    );
    samples.set(id, decoded);
    decoded.catch(() => samples.delete(id));
  }
  return samples.get(id);
}
async function loadVehicle() {
  const profile = state.profile;
  if (mix || pending === profile) {
    return;
  }
  pending = profile;
  try {
    const clips = Object.fromEntries(
      await Promise.all(
        Object.entries(profile.clips).map(async ([name, id]) => [name, await clip(id)]),
      ),
    );
    if (state.profile === profile && !mix && enabled) {
      mix = soundscape(ctx, master, profile, clips);
    }
  } catch {
    if (state.profile === profile) {
      enabled = false;
      mute();
      retry = true;
      label();
    }
  } finally {
    if (pending === profile) {
      pending = undefined;
    }
  }
}

// Called on the dispatcher's click, including keyboard activation in Safari.
export function enableAudio() {
  if (!enabled) {
    return;
  }
  try {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0;
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -10;
      limiter.knee.value = 6;
      limiter.ratio.value = 12;
      limiter.attack.value = 0.002;
      limiter.release.value = 0.14;
      master.connect(limiter).connect(ctx.destination);
    }
    ctx.resume().catch(() => {
      retry = true;
      enabled = false;
      label();
      mute();
    });
    mute();
    loadVehicle();
  } catch {
    enabled = false;
    label();
  }
}
document.addEventListener('visibilitychange', mute);
button.onclick = () => {
  retry = false;
  enabled = !enabled;
  if (!enabled) {
    passing?.([]);
  }
  try {
    localStorage.setItem(preference, enabled ? 'on' : 'off');
  } catch {
    /* Private window. */
  }
  label();
  if (enabled) {
    enableAudio();
  } else {
    mute();
  }
};
label();

export function transmission(dt, gas, reverse, brake, time, inside, pitch) {
  const frame = updateDrive(state, dt, {
    v,
    gas,
    reverse,
    brake,
    time,
    inside,
    pitch,
    slip: tyres.slip,
    joints,
    yard,
    wet: surface.name === 'wet',
    snow: surface.name === 'snow' || surface.name === 'packed',
    loaded,
    shoulder,
    impactSpeed,
  });
  gear = state.gear;
  rpm = state.rpm;
  if (enabled && !document.hidden) {
    mix?.update(frame);
  }
}
