// Half lengths, axle and window positions in metres. The nose points along +Z.
// Profiles are approximations for traffic, with room for bumpers and mirrors.
const classic = {
  name: '2106',
  half: 2.06,
  width: 1.62,
  axle: 1.21,
  belt: 0.87,
  roof: 1.44,
  rear: -1.35,
  back: -0.96,
  front: 1.08,
  top: 0.62,
};
const hatch = {
  name: '2109',
  half: 1.94,
  width: 1.65,
  axle: 1.23,
  belt: 0.86,
  roof: 1.4,
  rear: -1.9,
  back: -1.39,
  front: 1.04,
  top: 0.36,
};
const estate = {
  name: 'Kadett E',
  half: 2.065,
  width: 1.67,
  axle: 1.26,
  belt: 0.85,
  roof: 1.46,
  rear: -2.03,
  back: -1.88,
  front: 1.09,
  top: 0.36,
};
const passat = {
  name: 'Passat B3 Variant',
  half: 2.19,
  width: 1.705,
  axle: 1.312,
  belt: 0.87,
  roof: 1.45,
  rear: -2.145,
  back: -1.915,
  front: 1.135,
  top: 0.395,
};
const audi = {
  name: 'Audi 80 B4',
  half: 2.19,
  width: 1.695,
  axle: 1.305,
  belt: 0.855,
  roof: 1.38,
  rear: -1.58,
  back: -0.945,
  front: 1.09,
  top: 0.355,
};
const samara = {
  ...hatch,
  axleOffset: 0.12,
  name: '21099',
  half: 2.005,
  rear: -1.485,
  back: -0.918,
  front: 1.18,
  top: 0.5,
};
export const styles = [classic, hatch, null, estate, passat, null, audi, samara];
export const passengerVariants = styles.flatMap((s, i) => (s ? [i] : []));
