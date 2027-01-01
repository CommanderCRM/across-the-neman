const assert = require('node:assert/strict');
const es = require('esbuild');
const js = es.buildSync({
  stdin: {
    contents:
      "export * from './src/detail.js';export * from './src/pacing.js';export * from './src/network.js'",
    resolveDir: process.cwd(),
  },
  bundle: true,
  platform: 'node',
  write: false,
}).outputFiles[0].text;
const mod = {};
new Function('module', 'require', 'document', js)(mod, require, { hidden: false });
const { visibility, terrainIndices, pos, ground } = mod.exports;
const low = terrainIndices();
const vertices = new Set(low);
let area = 0;
for (let i = 0; i < low.length; i += 3) {
  const [a, b, c] = low.slice(i, i + 3);
  const x = (n) => n % 21;
  const y = (n) => Math.floor(n / 21);
  const twice = (x(b) - x(a)) * (y(c) - y(a)) - (y(b) - y(a)) * (x(c) - x(a));
  assert.ok(twice > 0);
  area += twice / 2;
}
assert.equal(area, 400);
for (let i = 0; i <= 20; i++) {
  for (const k of [i, 420 + i, 21 * i, 21 * i + 20]) {
    assert.ok(vertices.has(k));
  }
}
assert.ok(low.length < 1200);
const { pacer, controller, lowFPS } = mod.exports;
for (let hz = 30; hz <= 240; hz++) {
  for (const cap of [0, 30, 60, 120]) {
    const due = pacer();
    let count = 0;
    for (let i = 0; i < hz * 10; i++) {
      if (due((1000 * i) / hz, cap)) {
        count++;
      }
    }
    assert.ok(Math.abs(count - 10 * Math.min(hz, cap || hz)) <= 1, [hz, cap, count].join('/'));
  }
}
const slow = pacer();
assert.deepEqual(
  [0, 8.33, 25, 33.33, 41.67, 50, 58.33, 91.66, 100, 108.33].filter((t) => slow(t, 60)),
  [0, 25, 41.67, 58.33, 91.66, 108.33],
);
assert.equal(lowFPS([...Array(99).fill(10), 50]), 20);
const adjust = controller();

function simulate(fps, seconds) {
  let level;
  for (let i = 0; i < seconds * fps; i++) {
    level = adjust(1 / fps, 60);
    assert.equal(visibility(0.0035, true), 600);
  }
  return level;
}

assert.equal(simulate(60, 4), 0);
assert.equal(simulate(40, 1.5), 1);
assert.equal(simulate(30, 2), 2);
assert.equal(simulate(60, 24), 0);
assert.ok(visibility(0.017, true) < 180);
assert.ok(visibility(0.0035, false) <= 470);
let maxRise = 0;
for (let i = 400; i <= 1150; i += 5) {
  const a = pos(i);
  assert.ok(Math.abs(pos(i + 5).h - a.h) < 0.25);
  for (let d = -100; d <= 100; d += 5) {
    const b = pos(i, d);
    maxRise = Math.max(maxRise, ground(b.x, b.y) - a.h);
  }
}
console.log('Coarse triangles', low.length / 3, 'maximum rise within 100 m', maxRise);
assert.ok(maxRise < 6);
for (let s = 945; s <= 980; s++) {
  assert.ok(Math.abs(pos(s).h - 10.03) < 0.001);
}
for (let s = 1250; s <= 1810; s += 5) {
  for (let d = 75; d <= 350; d += 5) {
    const p = pos(s, -d);
    assert.ok(ground(p.x, p.y) < 4, 'Floodplain spike at ' + s + '/' + d);
  }
}

// At the Pagėgiai exit both surfaces share every vertex of the asphalt edge.
// Short inside bends must not fold over themselves.
const { branches, exitSections } = mod.exports;
for (const [s, side] of [
  [438, -1],
  [504, -1],
  [552, 1],
  [562, 1],
]) {
  const line = branches.find(([a]) => a.s === s);
  const rows = exitSections(line);
  for (let j = -4; j <= 4; j++) {
    const p = pos(s - side * j, side * 4.1);
    assert.deepEqual(rows[0][j + 4], [p.x, p.h, -p.y]);
  }
  const area = (a, b, c) => (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
  for (let i = 1; i < rows.length; i++) {
    for (let j = 0; j < 8; j++) {
      const a = rows[i - 1][j];
      const b = rows[i - 1][j + 1];
      const c = rows[i][j];
      const d = rows[i][j + 1];
      assert.ok(area(a, b, d) > 0 && area(a, d, c) > 0);
    }
  }
}
