const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { version } = require('../package.json');
const root = path.resolve(__dirname, '..');
const releases = path.join(root, 'releases');
fs.mkdirSync(releases, { recursive: true });
const temp = fs.mkdtempSync(path.join(releases, 'build-'));

function archive(suffix, cwd, files) {
  const name = 'Neman-' + version + suffix + '.zip';
  const out = path.join(temp, name);
  execFileSync('zip', ['-qrX', out, ...files, '-x', '*/.DS_Store', '*/__pycache__/*'], { cwd });
  fs.renameSync(out, path.join(releases, name));
  console.log(name);
}

archive('', path.join(root, 'dist'), [
  'index.html',
  'game.js',
  'style.css',
  'assets',
  'README.txt',
  'map-source',
  'THREE-LICENSE.txt',
  'LICENSE',
  'THIRD_PARTY.md',
]);
archive('-source', root, [
  'src',
  'tools',
  'assets',
  'tests',
  'docs',
  '.gitignore',
  'CONTRIBUTING.md',
  'CHANGELOG.md',
  'LICENSE',
  'THIRD_PARTY.md',
  'PLAY.txt',
  'README.md',
  'ROADMAP.md',
  'DEVELOPMENT.md',
  'package.json',
  'package-lock.json',
  'eslint.config.mjs',
  '.prettierrc.json',
]);
fs.rmdirSync(temp);
