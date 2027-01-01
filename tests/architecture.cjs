const assert = require('node:assert/strict');
const es = require('esbuild');
const js = es.buildSync({
  stdin: {
    contents:
      "export * from './src/world-config.js';export * from './tools/lanes.js';export * from './src/architecture.js';export * from './src/network.js';export * from './tools/sectors.js'",
    resolveDir: process.cwd(),
  },
  bundle: true,
  platform: 'node',
  write: false,
}).outputFiles[0].text;
const mod = {};
new Function('module', 'require', js)(mod, require);
const { design, ridge, sites, pos, bake, nearest, stalls } = mod.exports;
const regions = bake();
const trees = regions.flatMap((r) => r.pack.trees);
const counts = { panel: 0, brick: 0, pitched: 0, homes: 0 };
for (const { pack } of regions) {
  for (const [id, n, c] of pack.homes) {
    const site = sites[id];
    const style = design(site, id, n, c);
    assert.deepEqual(design(site, id, n, c), style);
    assert.ok(style.color >= 0 && style.color < 12);
    counts.homes++;
    for (const k of ['panel', 'brick', 'pitched']) {
      if (style[k]) {
        counts[k]++;
      }
    }
    if (style.pitched) {
      const spine = ridge(site.p, style.axis);
      assert.equal(new Set(spine).size, 2);
      assert.ok(spine.flat().every(Number.isFinite));
      assert.ok(!style.panel);
    }
  }
}
const { districts } = mod.exports;
const { network, roots } = districts;
assert.equal(mod.exports.connect(network, roots, null, false).length, network.length);
assert.equal(mod.exports.rural.length, 13);
for (const { drive } of mod.exports.rural) {
  assert.ok(network.some(([w, p]) => w === 4 && p === drive));
}
console.log('Connected streets and paths', network.length);
assert.ok(districts.connected > sites.length * 0.95);
assert.ok(trees.every(([x, y]) => districts.clear(x, y)));
assert.ok(regions.some(({ pack }) => pack.lanes.length === 0));
const ids = new Set(regions.flatMap(({ pack }) => pack.lanes));
for (const id of ids) {
  const [w, line] = districts.lines[id];
  assert.ok([1, 2, 4, 6].includes(w) && line.length > 1 && line.flat().every(Number.isFinite));
}
console.log(
  'Neighbourhood',
  districts.connected,
  sites.length,
  ids.size,
  'ways in streamed sectors',
);
console.log(counts);
assert.equal(counts.homes, sites.length);
for (const n of Object.values(counts)) {
  assert.ok(n > 0);
}
for (const [s] of stalls) {
  const q = pos(s, 9.25);
  let d = Infinity;
  for (const { p } of sites) {
    for (let i = 0; i < p.length; i++) {
      const [x, y] = p[i];
      const [u, v] = p[(i + 1) % p.length];
      const t = Math.min(
        1,
        Math.max(
          0,
          ((q.x - x) * (u - x) + (q.y - y) * (v - y)) / ((u - x) ** 2 + (v - y) ** 2 || 1),
        ),
      );
      d = Math.min(d, Math.hypot(q.x - x - t * (u - x), q.y - y - t * (v - y)));
    }
  }
  const tree = Math.min(...trees.map(([x, y]) => Math.hypot(x - q.x, y - q.y)));
  console.log('kiosk', s, d, tree);
  assert.ok(d > 3 && tree > 2.9 && nearest(q).d > 9);
}

const labels = regions.flatMap((r) => r.pack.homes).filter((h) => h[4]);
const expected = new Map(
  require('../assets/addresses.json').map(([id, ...data]) => [
    JSON.stringify(require('../assets/route.json').houses[id][1]),
    data,
  ]),
);
for (const [id, , , , label] of labels) {
  assert.deepEqual(label, expected.get(JSON.stringify(sites[id].p)));
}
for (const pattern of [/улица/i, /g\.$/]) {
  assert.ok(labels.some((h) => pattern.test(h[4][0])));
}
console.log('Tagged buildings near road', labels.length);

// Validate all streamed seams, not just the sectors around the spawn.
const seams = new Map();
const plants = new Set();
for (const { pack } of regions) {
  for (const [x, y, heights, fields] of pack.tiles) {
    const stride = Math.sqrt(heights.length);
    assert.equal(fields.length, heights.length);
    for (let i = 0; i < stride; i++) {
      for (const j of [0, stride - 1]) {
        for (const [u, v] of [
          [i, j],
          [j, i],
        ]) {
          const key = [x + u * mod.exports.cellSize, y + v * mod.exports.cellSize].join('/');
          const idx = v * stride + u;
          const vertex = [heights[idx], fields[idx]];
          if (seams.has(key)) {
            assert.deepEqual(seams.get(key), vertex);
          }
          seams.set(key, vertex);
        }
      }
    }
  }
  for (const [kind, x, y, h, height] of pack.cover) {
    plants.add(kind);
    assert.ok(Number.isFinite(h) && height > 0 && mod.exports.near(x, y)[1] > 13.98);
    if (kind === 'rush') {
      assert.ok(h >= 1.6 && h <= 3.13);
    }
  }
}
assert.deepEqual(plants, new Set(['scrub', 'rush', 'grass']));
assert.ok(trees.some((row) => row.length === 4));
