// Dimensions in metres, relative to the truck origin. The cab points along -Z.
// Collision probes deliberately allow the mirrors to overhang the shoulder.
export const mailTruck = {
  bodyType: 'van',
  // Mercedes-Benz 814 E, long chassis. 235/75 R17.5, nominal unloaded radius.
  wheelbase: 4.25,
  rearOffset: 1.65,
  axleZ: [-2.6, 1.65],
  halfTrack: 0.885,
  wheelRadius: (17.5 * 0.0254 + 2 * 0.235 * 0.75) / 2,
  maxSpeed: 24,
  acceleration: 2.95,
  braking: 7.6,
  collision: {
    longitudinal: [-3.76, 0, 3.76, -1.9, 1.9],
    lateral: [-1.28, 1.28],
    halfWidth: 1.36,
    halfLength: 3.89,
  },
  colors: { rim: 0x9ba099, trim: 0x252a29, paint: 0xb74628, cargo: 0x174c54, roof: 0xb7bfba },
  chassis: { y: 0.72, z: 0, width: 0.86, height: 0.22, length: 7.36 },
  cab: { y: 1.275, z: -2.72, width: 2.25, height: 0.86, length: 2.04 },
  glass: { y: 2.08, z: -2.67, width: 2.18, height: 0.78, length: 1.89 },
  cabRoof: { y: 2.535, z: -2.64, width: 2.25, height: 0.18, length: 1.95 },
  cargoBox: { y: 2.29, z: 1.14, width: 2.55, height: 2.29, length: 5.08 },
  cargoRoof: { y: 3.45, z: 1.14, width: 2.63, height: 0.105, length: 5.2 },
};
export const milkTruck = {
  bodyType: 'tank',
  wheelbase: 3.7,
  rearOffset: 1.62,
  axleZ: [-2.08, 1.62],
  halfTrack: 0.91,
  wheelRadius: 0.49,
  maxSpeed: 20,
  acceleration: 2.55,
  loadedAcceleration: 1.85,
  collision: {
    longitudinal: [-3, 0, 3, -1.5, 1.5],
    lateral: [-1.15, 1.15],
    halfWidth: 1.2,
    halfLength: 3.2,
  },
  colors: { blue: 0x508393, enamel: 0xe1dfc8, trim: 0x303436, rubber: 0x202021 },
  tank: {
    y: 1.89,
    z: 1.31,
    width: 2.02,
    length: 2.78,
    height: 1.62,
    ends: [-0.08, 2.7],
    capDepth: 0.53,
    hoops: [0.06, 1.32, 2.56],
    ladderZ: 3.12,
  },
};
// GAZ-2705, single cab. Body length includes the bumpers.
// The front overhang is estimated from the side profile.
const halfLength = 5.47 / 2;
const frontAxle = 0.99 - halfLength;
const wheelbase = 2.9;
export const gazelle = {
  bodyType: 'van',
  family: 'gazelle',
  wheelbase,
  rearOffset: frontAxle + wheelbase,
  axleZ: [frontAxle, frontAxle + wheelbase],
  halfTrack: 0.85,
  rearHalfTrack: 0.78,
  wheelRadius: 0.345,
  maxSpeed: 27,
  acceleration: 3.55,
  loadedAcceleration: 3.16,
  braking: 8.1,
  collision: {
    longitudinal: [-2.69, 0, 2.69, -1.34, 1.34],
    lateral: [-0.999, 0.999],
    halfWidth: 2.075 / 2,
    halfLength,
  },
};
export const breadTruck = {
  ...gazelle,
  bodyType: 'bread',
  acceleration: 3.38,
  loadedAcceleration: 3.04,
};
export const trafficPaint = [0x724436, 0x354854, 0xaaa79a, 0x32473d, 0x66433d, 0xced0cb, 0x67696a];
// Speeds are in m/s, acceleration in m/s², angles in radians.
export const driving = {
  stepsPerSecond: 90,
  reverseLimit: 5,
  reverseAcceleration: 2.6,
  rollingResistance: 2.6,
  braking: 10,
  loadedBraking: 6,
  steeringLimit: 0.67,
  speedSensitivity: 0.012,
  steeringRate: 1.32,
  returnRate: 2,
  cameraResponse: 6,
  rollResponse: 5,
  maxRoll: 0.058,
  rollGain: 0.009,
  sloshSpring: 22,
  sloshDamping: 3.4,
  sloshGain: 0.52,
};
