import { seededRandom } from './random.js';

// Crank-angle synthesis. A four-stroke cycle occupies two revolutions.
// Both layers span the same whole cycles and follow one playback rate.
const sampleRate = 24000;
const cycles = 40;
export const referenceRpm = 1200;
const cycleSize = (sampleRate * 120) / referenceRpm;
const cache = new Map();

function normalize(data) {
  let sum = 0;
  for (const x of data) {
    sum += x;
  }
  const mean = sum / data.length;
  let energy = 0;
  for (const x of data) {
    energy += (x - mean) ** 2;
  }
  const scale = 0.1 / Math.sqrt(energy / data.length);
  for (let i = 0; i < data.length; i++) {
    data[i] = (data[i] - mean) * scale;
  }
}

export function synthesize(profile) {
  const { order, banks } = profile;
  const inline = banks === 1;
  const four = order.length === 4;
  const rand = seededRandom(four ? 4026 : inline ? 366 : 53);
  const [fundamental, resonance, raspHz, clackHz] = four
    ? [82, 166, 295, 714]
    : inline
      ? [113, 178, 254, 978]
      : [86, 154, 320, 603];
  const length = cycleSize * cycles;
  const exhaust = new Float32Array(length);
  const mechanics = new Float32Array(length);
  const spacing = cycleSize / order.length;
  const pressures = order.map(() => 0.88 + 0.24 * rand());
  // Separate manifolds give successive V8 pulses unequal travel times.
  // The straight six feeds a common exhaust.
  for (let cycle = 0; cycle < cycles; cycle++) {
    for (const [index, cylinder] of order.entries()) {
      const farBank = !inline && cylinder > 4;
      const bankDelay = farBank ? 0.0031 : 0;
      const pressure = pressures[index] * (0.87 + rand() * 0.26) * (farBank ? 0.74 : 1);
      const jitter = spacing * (rand() - 0.5) * (inline ? 0.038 : 0.088);
      const fire = Math.round(cycle * cycleSize + spacing * index + jitter);
      const outlet = fire + Math.round(sampleRate * (0.004 + bankDelay + cylinder * 0.00009));
      let turbulence = 0;
      // Wrap decays into the first cycle instead of truncating the tail.
      for (let i = 0; i < sampleRate * 0.046; i++) {
        const t = i / sampleRate;
        const phase = t * Math.PI * 2;
        const hiss = rand() * 2 - 1;
        turbulence += 0.17 * (hiss - turbulence);
        const blast = Math.exp(-t * (four ? 121 : inline ? 138 : 109));
        const pressureWave = Math.sin(phase * fundamental) + 0.38 * Math.sin(phase * resonance);
        const rasp = Math.sin(phase * raspHz) * Math.exp(-t * 310);
        exhaust[(outlet + i) % length] +=
          pressure *
          (blast * (pressureWave + turbulence * 1.52) +
            rasp * (four ? 0.35 : inline ? 0.21 : 0.48));
        const knock = Math.exp(-t * (inline ? 440 : 310));
        const clack = Math.sin(phase * clackHz) * 0.55 + hiss;
        const valve = Math.max(0, t - 0.007);
        const tick = t > 0.007 ? Math.exp(-valve * 870) * hiss : 0;
        mechanics[(fire + i + length) % length] +=
          pressure * (clack * knock + tick * 0.76 + turbulence * blast);
      }
    }
  }
  normalize(exhaust);
  normalize(mechanics);
  return { exhaust, mechanics };
}

export function motorBuffers(ctx, profile) {
  if (!cache.has(profile)) {
    const layers = synthesize(profile);
    const buffer = (data) => {
      const audio = ctx.createBuffer(1, data.length, sampleRate);
      audio.copyToChannel(data, 0);
      return audio;
    };
    cache.set(profile, { exhaust: buffer(layers.exhaust), mechanics: buffer(layers.mechanics) });
  }
  return cache.get(profile);
}
