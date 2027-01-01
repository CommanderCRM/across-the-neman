import { cellSize } from './world-config.js';
import { surfaceHeight } from './network.js';
// Same two triangles as district.js, including the diagonal of each 6 m cell.
export function terrainAt(x, y) {
  const u = Math.floor(x / cellSize) * cellSize;
  const v = Math.floor(y / cellSize) * cellSize;
  const a = (x - u) / cellSize;
  const b = (y - v) / cellSize;
  return (
    (1 - Math.max(a, b)) * surfaceHeight(u, v) +
    Math.min(a, b) * surfaceHeight(u + cellSize, v + cellSize) +
    Math.abs(a - b) * (a > b ? surfaceHeight(u + cellSize, v) : surfaceHeight(u, v + cellSize))
  );
}
