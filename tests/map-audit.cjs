const assert = require('node:assert/strict');
const es = require('esbuild');
const lib = {};
const { outputFiles } = es.buildSync({
  entryPoints: ['tools/audit.js'],
  bundle: true,
  platform: 'node',
  write: false,
});
new Function('module', 'require', outputFiles[0].text)(lib, require);
const { inspectGraph, signedWedges } = lib.exports;
const a = { id: 1, x: 0, y: 0, s: 20, h: 3, adj: [] };
const b = { ...a, id: 2, s: 40, adj: [] };
a.adj.push([b, 0]);
b.adj.push([a, 0]);
const issues = () => inspectGraph([a, b]).errors;
assert.deepEqual(issues(), []);
b.h = 4;
assert.ok(issues().length);
b.x = 20;
assert.ok(issues().length);
a.adj[0][1] = b.adj[0][1] = 20;
assert.deepEqual(issues(), []);
assert.equal(inspectGraph([a, b]).maxGradePercent, 5);
b.h = 7;
assert.ok(issues().length);
b.h = 4;
a.adj.push([b, 20]);
assert.ok(issues().length);
a.adj = [];
assert.ok(issues().length);
const fan = {
  center: [0, 0, 0],
  points: [
    [1, 0, 0],
    [0, 0, -1],
    [-1, 0, 0],
    [0, 0, 1],
  ],
};
assert.ok(signedWedges(fan).every((n) => n > 0));
fan.points.reverse();
assert.ok(signedWedges(fan).some((n) => n < 0));
console.log(
  'Graph aliases, height, cost, grade, duplicate, disconnected and inverted junction fixtures OK',
);
