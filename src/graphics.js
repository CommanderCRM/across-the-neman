import { onLanguageChange, tr } from './language.js';
const $ = (id) => document.getElementById(id);
const defaults = (high) => ({
  resolution: high ? '80' : 'auto',
  mirrors: high ? '320' : '192',
  mirrorRate: high ? '20' : '10',
  aa: high ? 'FXAA' : 'off',
  shadows: high ? 'both' : 'near',
  contact: high,
  water: high,
  road: high,
  post: high,
});
const key = 'neman.graphics.126';
export const graphics = { ...defaults(true), trafficDensity: '1' };
export let quality = 1;

export function bindGraphics(msaa, apply) {
  if (!msaa) {
    $('aa').querySelector('[value=MSAA]').disabled = true;
  }
  function label() {
    $('quality').textContent = quality ? tr('Графика · высокая') : tr('Графика · лёгкая');
  }
  onLanguageChange(label);
  function sync() {
    for (const [id, value] of Object.entries(graphics)) {
      if (typeof value === 'boolean') {
        $(id).checked = value;
      } else {
        $(id).value = value;
      }
    }
    label();
    apply();
  }
  function save() {
    sync();
    try {
      localStorage.setItem(key, JSON.stringify({ quality, ...graphics }));
    } catch {
      /* Storage may be disabled for file URLs. */
    }
  }
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(key));
  } catch {
    /* Storage may be disabled for file URLs. */
  }
  if (saved?.quality === 0) {
    quality = 0;
  }
  Object.assign(graphics, defaults(!!quality));
  for (const [id, value] of Object.entries(graphics)) {
    const input = $(id);
    const choice = saved?.[id];
    if (
      typeof value === 'boolean'
        ? typeof choice === 'boolean'
        : [...input.options].some((o) => !o.disabled && o.value === choice)
    ) {
      graphics[id] = choice;
    }
    input.onchange = () => {
      graphics[id] = input.type === 'checkbox' ? input.checked : input.value;
      save();
    };
  }
  $('quality').onclick = () => {
    quality = 1 - quality;
    Object.assign(graphics, defaults(!!quality));
    save();
  };
  $('standard').onclick = () => {
    Object.assign(graphics, defaults(!!quality));
    save();
  };
  sync();
}
