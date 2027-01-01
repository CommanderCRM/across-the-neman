import js from '@eslint/js';
import globals from 'globals';

const readonly = (names) => Object.fromEntries(names.map((name) => [name, 'readonly']));
export default [
  js.configs.recommended,
  {
    rules: {
      curly: ['error', 'all'],
      'one-var': ['error', 'never'],
      'prefer-const': 'error',
    },
  },
  {
    files: ['src/**/*.js', 'tests/**/*.js'],
    languageOptions: {
      globals: { ...globals.browser, ...readonly(['__TEST__', '__MANIFEST__']) },
    },
  },
  {
    files: ['tools/**/*.{js,cjs}', 'tests/**/*.cjs', 'eslint.config.mjs'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['tests/**/*.cjs', 'tests/stream.js'],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
        ...readonly([
          'tick',
          'visit',
          'zones',
          'trip',
          'mirrorStats',
          'inspectTown',
          'inspectRear',
          'inspectPlate',
          'inspectTraffic',
          'exitView',
          'measureRender',
          'shoulderView',
          'dairyVisit',
          'graphicsState',
          'depart',
        ]),
        t: 'writable',
      },
    },
  },
];
