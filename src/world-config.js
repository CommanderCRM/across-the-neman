// One sector contains a 4 × 4 grid of terrain patches. Each edge includes both endpoints.
export const cellSize = 6;
export const cellsPerPatch = 20;
export const rowStride = cellsPerPatch + 1;
export const patchSize = cellSize * cellsPerPatch;
export const sectorSize = patchSize * 4;
export const heightUnitsPerMetre = 1000;
export const streaming = {
  initialRadius: 640,
  prefetchRadius: 840,
  releaseRadius: 1060,
  retryMs: 15000,
  yieldMs: 16,
  updateDistance: 12,
  lodDistance: 4,
  lodRangeChange: 5,
  visibilityMargin: 70,
};

// Additional built-up areas can opt into streaming by adding rectangles
// in the local XY frame. Keep the existing transport corridors as a base.
export const terrainCoverage = {
  radius: 560,
  corridorBounds: { west: -6720, east: 1800, north: -3000, south: 360 },
  districts: [{ west: -840, east: 1980, north: -1180, south: 600 }],
};

// Local station metres shared by the rendered deck and axle contacts.
export const bridgeJoints = { first: 2488, spacing: 40, count: 11 };
