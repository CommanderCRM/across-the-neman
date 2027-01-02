import { referenceRpm, synthesize } from './combustion.js';
import { diesel, petrol, zmz4026 } from './drivetrain.js';
import { seededRandom } from './random.js';

export function passBy(car, listener, inside) {
  const dx = car.p.x - listener.x;
  const dy = car.p.y - listener.y;
  const range = Math.max(1, Math.hypot(dx, dy));
  const vx = car.speed * Math.sin(car.p.t) - listener.speed * Math.sin(listener.t);
  const vy = car.speed * Math.cos(car.p.t) - listener.speed * Math.cos(listener.t);
  const radial = (vx * dx + vy * dy) / range;
  const doppler = 343 / (343 + radial);
  const pan = (dx * Math.cos(listener.t) - dy * Math.sin(listener.t)) / range;
  const profile = car.kind === 'mail' ? diesel : car.kind === 'milk' ? petrol : zmz4026;
  const heavy = profile !== zmz4026;
  const attenuation = Math.max(0, 1 - range / 68) / (1 + (range / 7) ** 1.5);
  const level = attenuation * (inside ? 0.36 : 1) * (heavy ? 1.18 : 0.88);
  const rpm = profile.idle + Math.min(profile.shift - profile.idle, car.speed * (heavy ? 96 : 142));
  return {
    profile,
    pan: pan * 0.91,
    motor: level * (0.32 + 0.019 * car.speed),
    tyres: level * Math.min(1, car.speed / 16) * 0.32,
    pitch: (doppler * rpm) / referenceRpm,
    roll: doppler * (0.67 + car.speed * 0.035),
    cutoff: (inside ? 920 : 4700) / (1 + range * 0.055),
  };
}

// A passing source keeps its own stereo position while neighbours change order.
export function trafficMixer(ctx, output) {
  const random = seededRandom(141);
  const engines = new Map();
  const voices = new Map();
  const noise = ctx.createBuffer(1, 48000, 24000);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    samples[i] = random() * 2 - 1;
  }
  function create(profile) {
    if (!engines.has(profile)) {
      const { exhaust, mechanics } = synthesize(profile, 20);
      const layer = ctx.createBuffer(1, exhaust.length, 24000);
      for (let i = 0; i < exhaust.length; i++) {
        exhaust[i] += 0.32 * mechanics[i];
      }
      layer.copyToChannel(exhaust, 0);
      engines.set(profile, layer);
    }
    const filter = ctx.createBiquadFilter();
    filter.Q.value = -3;
    const stereo = ctx.createStereoPanner();
    filter.connect(stereo).connect(output);
    function loop(buffer, input) {
      const gain = ctx.createGain();
      gain.gain.value = 0;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(gain).connect(input);
      source.start(0, random() * buffer.duration);
      return { source, gain: gain.gain };
    }
    const tread = ctx.createBiquadFilter();
    tread.type = 'bandpass';
    tread.frequency.value = 1050;
    tread.Q.value = 0.7;
    tread.connect(filter);
    const motor = loop(engines.get(profile), filter);
    const tyres = loop(noise, tread);
    return {
      update(now, s) {
        stereo.pan.setTargetAtTime(s.pan, now, 0.032);
        filter.frequency.setTargetAtTime(s.cutoff, now, 0.04);
        motor.gain.setTargetAtTime(s.motor, now, 0.036);
        tyres.gain.setTargetAtTime(s.tyres, now, 0.036);
        motor.source.playbackRate.setTargetAtTime(s.pitch, now, 0.045);
        tyres.source.playbackRate.setTargetAtTime(s.roll, now, 0.045);
      },
      stop(now) {
        for (const layer of [motor, tyres]) {
          layer.gain.setTargetAtTime(0, now, 0.018);
          layer.source.stop(now + 0.12);
        }
      },
    };
  }
  return (cars, listener, inside) => {
    const now = ctx.currentTime;
    const active = cars.slice(0, 4).filter((c) => c.range < 68);
    for (const [car, voice] of voices) {
      if (!active.includes(car)) {
        voice.stop(now);
        voices.delete(car);
      }
    }
    for (const car of active) {
      const s = passBy(car, listener, inside);
      if (!voices.has(car)) {
        voices.set(car, create(s.profile));
      }
      voices.get(car).update(now, s);
    }
  };
}
