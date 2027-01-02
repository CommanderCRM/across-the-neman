import { referenceRpm, motorBuffers } from './combustion.js';
import { seededRandom } from './random.js';
import { diesel } from './drivetrain.js';

// Web Audio runs independently of the rendering loop. Continuous layers
// share one graph per vehicle. Only transient events allocate short voices.
export function soundscape(ctx, output, profile, clips) {
  const isDiesel = profile === diesel;
  const random = seededRandom(isDiesel ? 814 : 53);
  const cabin = ctx.createBiquadFilter();
  cabin.frequency.value = 17000;
  cabin.Q.value = -3;
  cabin.connect(output);
  // Two short, filtered reflections from nearby yard walls.
  const reflections = [0.039, 0.078].map((seconds) => {
    const delay = ctx.createDelay(0.1);
    delay.delayTime.value = seconds;
    const wall = ctx.createBiquadFilter();
    wall.frequency.value = 1650;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    cabin.connect(delay).connect(wall).connect(gain).connect(output);
    return gain;
  });
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    data[i] = random() * 2 - 1;
  }
  const sources = new Set();
  function loop(buffer) {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    return src;
  }
  function voice(source, cutoff, type = 'lowpass', q = 0) {
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.value = cutoff;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(cabin);
    source.start(0, source.buffer === noise ? random() : 0);
    sources.add(source);
    return (now, level, pitch, hz = cutoff) => {
      gain.gain.setTargetAtTime(level, now, 0.035);
      filter.frequency.setTargetAtTime(hz, now, 0.042);
      (source.playbackRate ?? source.frequency).setTargetAtTime(pitch, now, 0.034);
    };
  }
  const buffers = motorBuffers(ctx, profile);
  function motorLayer(buffer) {
    const src = loop(buffer);
    src.playbackRate.value = profile.idle / referenceRpm;
    return src;
  }
  const exhaust = voice(motorLayer(buffers.exhaust), 650);
  const mechanics = voice(motorLayer(buffers.mechanics), 4700);
  const rolling = voice(loop(clips.road), 1600);
  // Fixed body resonances continue to colour the sound as rpm changes.
  const induction = voice(loop(noise), isDiesel ? 245 : 570, 'bandpass', 2.4);
  const transmission = ctx.createOscillator();
  transmission.type = 'triangle';
  const whine = voice(transmission, 1540);
  const tread = voice(loop(noise), 360, 'bandpass', 0.8);
  const spray = voice(loop(noise), 2200, 'bandpass', 0.72);
  const gravel = voice(loop(noise), 630, 'bandpass', 2.2);
  const friction = voice(loop(noise), 860, 'bandpass', 8);
  const squeak = voice(loop(noise), 2100, 'bandpass', 29);
  const brake = voice(loop(noise), 410, 'bandpass', 2);

  function transient(now, level, hz, decay, q = 1, attack = 0.006) {
    const src = loop(noise);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = hz;
    filter.Q.value = q;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, now);
    env.gain.linearRampToValueAtTime(level, now + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, now + decay);
    src.connect(filter).connect(env).connect(cabin);
    sources.add(src);
    src.onended = () => sources.delete(src);
    src.start(now, random());
    src.stop(now + decay + 0.01);
  }
  function update(s, now = ctx.currentTime) {
    const { speed, rpm, load, backwards, shoulder, skid, hit } = s;
    reflections.forEach((g, i) =>
      g.gain.setTargetAtTime((s.yard ?? 0) * (i ? 0.105 : 0.19), now, 0.09),
    );
    if (s.joints && speed > 0.18) {
      const amount = Math.min(1, speed / 12) * (s.loaded ? 1.18 : 1);
      for (let i = 0; i < s.joints; i++) {
        transient(now + 0.022 * i, amount * 0.94, profile.bodyHz, 0.16, 1.9);
        transient(now + 0.022 * i, amount * 0.33, 830, 0.06);
      }
    }
    const road = Math.min(1, speed / 21);
    const spin = Math.min(1, speed / 2);
    const flutter = Math.sin(now * 29) + 0.5 * Math.sin(now * 53);
    cabin.frequency.setTargetAtTime(s.inside ? 1650 : 16500, now, 0.08);
    const rate = rpm / referenceRpm;
    const rev = Math.min(1, Math.max(0, (rpm - profile.idle) / (profile.shift - profile.idle)));
    const overrun = rev * (1 - load);
    exhaust(
      now,
      (isDiesel ? 0.62 : 0.72) + load * 0.58 + overrun * 0.14,
      rate,
      (isDiesel ? 420 : 360) + load * (isDiesel ? 580 : 870) + rev * 270,
    );
    mechanics(
      now,
      isDiesel ? 0.37 + 0.24 * load : 0.155 + 0.105 * load,
      rate,
      isDiesel ? 5200 : 2450,
    );
    induction(now, (0.042 + 0.23 * load + 0.06 * overrun) * (0.6 + rev), 0.84 + rev * 0.31);
    rolling(
      now,
      Math.sqrt(road) * (s.inside ? 1.95 : 1.26) * (1 - 0.55 * shoulder),
      0.73 + road * 0.52,
    );
    whine(
      now,
      spin * (backwards ? 0.049 : 0.006) * (1 + load * 0.25),
      backwards ? 90 + speed * profile.whine : 95 + speed * 22,
    );
    tread(now, Math.sqrt(road) * (isDiesel ? 0.29 : 0.33), 0.62 + road * 0.72, 170 + road * 340);
    spray(
      now,
      road * (s.wet ? 0.165 : s.snow ? 0.034 : 0.068) * (1 - shoulder * 0.65),
      0.74 + road * 0.52,
      1450 + road * 1380,
    );
    gravel(now, shoulder * Math.sqrt(road) * (0.65 + 0.13 * flutter), 0.6 + road * 0.71);
    friction(
      now,
      skid * (s.snow ? 0.42 : isDiesel ? 0.62 : 0.7),
      1,
      (s.snow ? 325 : isDiesel ? 910 : 755) + speed * 13 + flutter * 36,
    );
    squeak(now, skid * (s.snow ? 0.048 : 0.32), 1, 1830 + flutter * 89 + road * 310);
    brake(
      now,
      s.braking ? 0.27 * spin : 0,
      0.74 + road * 0.29,
      (isDiesel ? 410 : 540) + road * 310,
    );
    if (s.release > 0.1 && isDiesel) {
      const air = ctx.createBufferSource();
      air.buffer = clips.air;
      air.playbackRate.value = 0.95 + random() * 0.1;
      const level = ctx.createGain();
      level.gain.value = 0.91 * s.release;
      air.connect(level).connect(cabin);
      sources.add(air);
      air.onended = () => sources.delete(air);
      air.start(now);
    }
    if (s.changed) {
      transient(now, 0.22, profile.bodyHz * 2, 0.115);
    }
    if (hit) {
      const strength = Math.sqrt(hit);
      transient(now, 2.65 * strength, profile.bodyHz, 0.46, 0.7);
      transient(now, 0.68 * strength, 1770, 0.156);
      transient(
        now + 0.038,
        1.02 * strength,
        isDiesel ? 430 : s.loaded ? 285 : 580,
        isDiesel ? 0.34 : 0.59,
        6,
      );
      transient(now + 0.092, 0.44 * strength, isDiesel ? 730 : 960, 0.32, 3);
    }
  }
  return {
    update,
    dispose() {
      for (const source of sources) {
        source.stop();
      }
      sources.clear();
      cabin.disconnect();
      for (const gain of reflections) {
        gain.disconnect();
      }
    },
  };
}
