import { tr } from './language.js';
import * as T from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

export const manifest = __MANIFEST__;
const pending = new Map();
// Classic scripts work from a file URL. Drop the script and its callback after each read.
window.nemanReceive = (id, value) => pending.get(id)?.resolve(value);

export function request(id) {
  if (pending.has(id)) {
    return pending.get(id).promise;
  }
  const script = document.createElement('script');
  let resolve;
  let reject;
  const promise = new Promise((yes, no) => {
    resolve = yes;
    reject = no;
  });
  const fail = () => reject(new Error(tr('Файл недоступен: assets/') + id + '.js'));
  script.src = 'assets/' + id + '.js';
  script.onerror = script.onload = fail;
  const timeout = setTimeout(fail, 25000);
  const task = {
    resolve,
    promise: promise.finally(() => {
      clearTimeout(timeout);
      pending.delete(id);
      script.remove();
    }),
  };
  pending.set(id, task);
  document.head.append(script);
  return task.promise;
}

export const maps = {};
export let hdr;

async function image(id) {
  const img = new Image();
  img.src = 'data:image/jpeg;base64,' + (await request(id));
  await img.decode();
  return img;
}

async function load(id) {
  if (id.endsWith('_hdri')) {
    const raw = atob(await request(id));
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) {
      bytes[i] = raw.charCodeAt(i);
    }
    const { data, width, height } = new RGBELoader().parse(bytes.buffer);
    hdr = new T.DataTexture(data, width, height, T.RGBAFormat, T.HalfFloatType);
    hdr.flipY = true;
    hdr.minFilter = hdr.magFilter = T.LinearFilter;
    hdr.mapping = T.EquirectangularReflectionMapping;
    hdr.needsUpdate = true;
    return;
  }
  const tex = (maps[id] = new T.Texture());
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = 6;
  if (id.endsWith('Diffuse')) {
    tex.colorSpace = T.SRGBColorSpace;
  }
  if (details.includes(id)) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 2;
    const g = canvas.getContext('2d');
    g.fillStyle = id.endsWith('Rough') ? '#898989' : '#8080ff';
    g.fillRect(0, 0, 2, 2);
    tex.image = canvas;
  } else {
    tex.image = await image(id);
  }
  tex.needsUpdate = true;
}

const details = manifest.textures.filter((id) => /(_nor_gl|_Rough)$/.test(id));

export async function preload() {
  const loading = document.getElementById('loading');
  let n = 0;
  await Promise.all(
    manifest.textures.map(async (id) => {
      await load(id);
      loading.textContent =
        tr('ЧЕРЕЗ НЕМАН　·　Материалы ') + ++n + ' / ' + manifest.textures.length;
    }),
  );
  loading.textContent = tr('ЧЕРЕЗ НЕМАН　·　Pagėgiai');
}

export function warn(error) {
  const el = document.getElementById('warning');
  el.hidden = false;
  el.textContent = error.message + tr(' · Проверьте распаковку архива');
  console.error(error);
}

export async function upgrade() {
  for (const id of details) {
    try {
      const full = await image(id);
      // Immutable WebGL storage must be recreated when the 2x2 placeholder grows.
      maps[id].dispose();
      maps[id].image = full;
      maps[id].needsUpdate = true;
    } catch (error) {
      warn(error);
    }
    await new Promise((resolve) => setTimeout(resolve, 80));
  }
}
