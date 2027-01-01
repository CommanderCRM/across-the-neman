import { cellsPerPatch, rowStride } from './world-config.js';

// Weather controls the horizon. Frame load only affects local detail.
export function visibility(density, high) {
  return Math.max(175, Math.min(high ? 650 : 470, 2.1 / density));
}

// Keep all boundary vertices so adjacent patches can use different resolutions.
export function terrainIndices() {
  const coarse = [];
  function remap(i) {
    const x = i % rowStride;
    const y = Math.floor(i / rowStride);
    if (!x || !y || x === cellsPerPatch || y === cellsPerPatch) {
      return i;
    }
    return Math.max(2, x - (x % 2)) + rowStride * Math.max(2, y - (y % 2));
  }
  for (let y = 1; y <= cellsPerPatch; y++) {
    for (let x = 1; x <= cellsPerPatch; x++) {
      const k = x + y * rowStride;
      for (const tri of [
        [k - rowStride - 1, k - rowStride, k],
        [k, k - 1, k - rowStride - 1],
      ]) {
        const [a, b, c] = tri.map(remap);
        if (a !== b && b !== c && a !== c) {
          coarse.push(a, b, c);
        }
      }
    }
  }
  return coarse;
}

export function detailList(root) {
  const entries = [];
  root.traverse((m) => {
    if (!m.isMesh) {
      return;
    }
    // Keep terrain and building shells in the mirror, omit furniture,
    // small signs, branches and instanced facade decoration.
    if (!m.userData.lod && !m.userData.block) {
      m.layers.set(1);
    }
    if (!m.boundingSphere && m.isInstancedMesh) {
      m.computeBoundingSphere();
    }
    if (!m.geometry.boundingSphere) {
      m.geometry.computeBoundingSphere();
    }
    const sphere = m.isInstancedMesh
      ? m.boundingSphere
      : m.geometry.boundingSphere.clone().applyMatrix4(m.matrixWorld);
    entries.push({ m, sphere, cast: m.castShadow });
  });
  return entries;
}

export function updateDetail(entries, p, far, level = 0) {
  for (const { m, sphere, cast } of entries) {
    const d = Math.hypot(sphere.center.x - p.x, sphere.center.z + p.y) - sphere.radius;
    const { lod, block, proxy } = m.userData;
    if (block) {
      const range = Math.hypot(block.x - p.x, block.z + p.y) - block.radius;
      if (range > 315) {
        block.distant = true;
      } else if (range < 285) {
        block.distant = false;
      }
      if (block.distant !== proxy) {
        m.visible = false;
        continue;
      }
    }
    m.visible =
      d <
      Math.min(
        far + 35,
        m.userData.detailOnly
          ? Math.min(185 - 30 * level, far * 0.56, m.userData.detailRange ?? Infinity)
          : Infinity,
      );
    if (!m.visible) {
      continue;
    }
    if (cast) {
      m.castShadow = d < (m.userData.detailOnly ? 65 : 145);
    }
    const tree = m.userData.tree;
    if (tree) {
      if (d > 105 - level * 13) {
        m.geometry = tree.low;
      } else if (d < 88 - level * 13) {
        m.geometry = tree.high;
      }
    }
    if (lod) {
      const cutoff = Math.min(180 - level * 25, far * 0.4);
      if (d > cutoff + 12) {
        m.geometry.setDrawRange(lod.high, lod.low);
      } else if (d < cutoff - 12) {
        m.geometry.setDrawRange(0, lod.high);
      }
    }
  }
}
