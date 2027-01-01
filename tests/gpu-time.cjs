const assert = require('node:assert/strict');
const es = require('esbuild');
const js = es.buildSync({
  entryPoints: ['src/gpu-time.js'],
  bundle: true,
  platform: 'node',
  write: false,
}).outputFiles[0].text;
const mod = {};
new Function('module', 'require', js)(mod, require);
const { gpuTimer } = mod.exports;
let ready = false;
let disjoint = false;
let created = 0;
let deleted = 0;
let active = false;
const gl = {
  getExtension: () => ({ TIME_ELAPSED_EXT: 1, GPU_DISJOINT_EXT: 2 }),
  QUERY_RESULT_AVAILABLE: 3,
  QUERY_RESULT: 4,
  isContextLost: () => false,
  getParameter: () => disjoint,
  createQuery() {
    return ++created;
  },
  beginQuery() {
    assert.ok(!active);
    active = true;
  },
  endQuery() {
    assert.ok(active);
    active = false;
  },
  deleteQuery() {
    deleted++;
  },
  getQueryParameter(q, p) {
    if (p === 3) {
      return ready;
    }
    assert.ok(ready);
    return 1230000 * q;
  },
};
const timer = gpuTimer(gl);
const draw = () => {
  const row = Array(13).fill(null);
  timer.begin();
  timer.end(row);
  return row;
};
const a = draw();
const b = draw();
assert.equal(a[10], null);
ready = true;
const c = draw();
assert.equal(a[10], 1.23);
assert.equal(b[10], 2.46);
disjoint = true;
draw();
assert.equal(c[10], null);
ready = disjoint = false;
for (let i = 0; i < 30; i++) {
  draw();
}
assert.equal(created - deleted, 12);
timer.finish();
assert.equal(created, deleted);
assert.ok(!active);
console.log('Simulated GPU queries: delayed, disjoint, bounded queue, cleanup OK');
