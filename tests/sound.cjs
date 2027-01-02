const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');
const es = require('esbuild');

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.context().setOffline(true);
    await page.evaluate(() => {
      window.nemanReceive = (name, value) => {
        window[name] = value;
      };
    });
    const code = es.buildSync({
      stdin: {
        contents:
          "export * from './src/combustion.js';export * from './src/drivetrain.js';export * from './src/soundscape.js';export * from './src/passing.js';",
        resolveDir: process.cwd(),
      },
      write: false,
      bundle: true,
      globalName: 'driveAudio',
    }).outputFiles[0].text;
    await page.addScriptTag({ content: code });

    const passing = await page.evaluate(async () => {
      const api = window.driveAudio;
      const listener = { x: 0, y: 0, t: 0, speed: 13 };
      const car = { p: { x: -4, y: 0, t: Math.PI }, speed: 14, range: 4, kind: 'mail' };
      async function levels(inside) {
        const ctx = new OfflineAudioContext(2, 12000, 24000);
        const update = api.trafficMixer(ctx, ctx.destination);
        update([car], listener, inside);
        const buffer = await ctx.startRendering();
        return [0, 1].map((i) =>
          Math.sqrt(buffer.getChannelData(i).reduce((a, b) => a + b * b, 0) / buffer.length),
        );
      }
      const left = await levels(false);
      const cab = await levels(true);
      car.p.x = 4;
      const right = await levels(false);
      car.p.y = 14;
      const approaching = api.passBy(car, listener, false).pitch;
      car.p.y = -14;
      const leaving = api.passBy(car, listener, false).pitch;
      return { left, right, cab, approaching, leaving };
    });
    console.log('Passing truck', passing);
    assert.ok(passing.left[0] > passing.left[1] * 3 && passing.right[1] > passing.right[0] * 3);
    assert.ok(passing.cab[0] > 0.0001 && passing.cab[0] < passing.left[0] * 0.5);
    assert.ok(passing.approaching > passing.leaving);

    const environment = await page.evaluate(async () => {
      const api = window.driveAudio;
      async function render(joints, yard) {
        const ctx = new OfflineAudioContext(1, 24000, 24000);
        const mix = api.soundscape(ctx, ctx.destination, api.petrol, {
          road: ctx.createBuffer(1, 24000, 24000),
        });
        mix.update(
          {
            ...api.updateDrive(api.drivetrain(api.petrol), 1 / 60, {
              v: 12,
              time: 0,
              gas: true,
              impactSpeed: 0,
              shoulder: 0,
            }),
            joints,
            yard,
          },
          0,
        );
        return (await ctx.startRendering()).getChannelData(0);
      }
      const plain = await render(0, 0);
      const delta = (data, start, end) =>
        Math.max(...data.slice(start, end).map((x, i) => Math.abs(x - plain[i + start])));
      const joint = await render(1, 0);
      const yard = await render(0, 1);
      return {
        impact: delta(joint, 0, 5000),
        tail: delta(joint, 8000, 16000),
        direct: delta(yard, 0, 800),
        echo: delta(yard, 2500, 12000),
      };
    });
    console.log('Road and yard differences', environment);
    assert.ok(environment.impact > 0.01 && environment.tail < 0.0001);
    assert.ok(environment.direct < 0.0001 && environment.echo > 0.001);
    const captures = [];
    for (const key of ['diesel', 'petrol', 'zmz4026']) {
      const { clips } = await page.evaluate((k) => window.driveAudio[k], key);
      for (const id of Object.values(clips)) {
        await page.addScriptTag({ path: 'dist/assets/' + id + '.js' });
      }
      const spectrum = await page.evaluate((k) => {
        const api = window.driveAudio;
        const profile = api[k];
        const { exhaust } = api.synthesize(profile);
        const amplitude = (order) => {
          let x = 0;
          let y = 0;
          for (let i = 0; i < exhaust.length; i++) {
            const phase = (2 * Math.PI * order * api.referenceRpm * i) / (120 * 24000);
            x += exhaust[i] * Math.cos(phase);
            y += exhaust[i] * Math.sin(phase);
          }
          return Math.hypot(x, y) / exhaust.length;
        };
        const slope = (pitch) =>
          api.updateDrive(api.drivetrain(profile), 0.1, {
            pitch,
            v: 3,
            gas: true,
            steer: 0,
            wheelbase: 4,
            time: 1,
          }).load;
        const firing = profile.order.length;
        return {
          primary: amplitude(firing),
          second: amplitude(2 * firing),
          up: slope(0.05),
          down: slope(-0.05),
        };
      }, key);
      assert.ok(spectrum.up > spectrum.down && spectrum.primary > 0.01);
      if (key === 'zmz4026') {
        assert.ok(spectrum.second > 0.005);
      } else {
        assert.equal(spectrum.second > spectrum.primary, key === 'diesel');
      }
      assert.deepEqual(Object.keys(clips).sort(), key === 'diesel' ? ['air', 'road'] : ['road']);
      const result = await page.evaluate(async (k) => {
        const api = window.driveAudio;
        const profile = api[k];
        const state = api.drivetrain(profile);
        const rate = 24000;
        const ctx = new OfflineAudioContext(1, rate * 10, rate);
        const clips = {};
        for (const [name, id] of Object.entries(profile.clips)) {
          clips[name] = await ctx.decodeAudioData(
            Uint8Array.from(atob(window[id]), (c) => c.charCodeAt(0)).buffer,
          );
        }
        const mix = api.soundscape(ctx, ctx.destination, profile, clips);
        const frames = [];
        for (let i = 0; i < 600; i++) {
          const t = i / 60;
          const v =
            t < 1
              ? 0
              : t < 5
                ? 3 * (t - 1)
                : t < 6.5
                  ? 12 - 8 * (t - 5)
                  : t < 7
                    ? 0
                    : t < 9
                      ? -2.5 * (t - 7)
                      : 0;
          const frame = api.updateDrive(state, 1 / 60, {
            v,
            gas: t >= 1 && t < 5,
            reverse: t >= 7 && t < 9,
            brake: t >= 5 && t < 6.5,
            slip: t > 4.5 && t < 5 ? 0.31 : t >= 5 && t < 5.4 ? 0.19 : 0,
            joints: i === 220 ? 1 : 0,
            yard: t < 1 ? 1 : 0,
            loaded: k !== 'diesel',
            shoulder: t > 3 && t < 4 ? 0.55 : 0,
            impactSpeed: i === 540 || i === 541 ? 5 : 0,
            inside: false,
            time: t,
          });
          frames.push(frame);
          mix.update(frame, t);
        }
        const signal = (await ctx.startRendering()).getChannelData(0);
        const energy = [];
        let peak = 0;
        for (let i = 0; i < signal.length; i += 2400) {
          let sum = 0;
          for (const n of signal.subarray(i, i + 2400)) {
            peak = Math.max(peak, Math.abs(n));
            sum += n * n;
          }
          energy.push(Math.sqrt(sum / 2400));
        }
        return {
          energy,
          peak,
          idle: frames[50].rpm,
          reverse: frames[530].rpm,
          shifts: frames.filter((f) => f.changed).length,
          impacts: frames.filter((f) => f.hit).length,
          turn: frames[299].skid,
          straight: frames[250].skid,
          braking: frames[313].skid,
          pcm: btoa(
            Array.from(
              new Uint8Array(Int16Array.from(signal, (x) => Math.round(x * 25000)).buffer),
              (b) => String.fromCharCode(b),
            ).join(''),
          ),
        };
      }, key);
      const { pcm, energy, ...stats } = result;
      console.log(key, stats, 'min RMS', Math.min(...energy));
      const bytes = Buffer.from(pcm, 'base64');
      captures.push(bytes);
      if (process.env.NEMAN_CAPTURE) {
        fs.writeFileSync(require('node:path').join(process.env.NEMAN_CAPTURE, key + '.pcm'), bytes);
      }
      assert.ok(result.peak < 1 && Math.min(...energy) > 0.004);
      assert.ok(result.reverse > 2 * result.idle && result.shifts >= 2);
      assert.equal(result.impacts, 1);
      assert.ok(result.turn > 0 && result.braking > 0 && result.straight === 0);
    }
    assert.equal(captures.length, 3);
    assert.ok(!captures[0].equals(captures[1]));
    assert.ok(!captures[2].equals(captures[1]) && !captures[2].equals(captures[0]));
  } finally {
    await browser.close();
  }
})();
