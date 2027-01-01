import { stops } from './network.js';
export const regions = {
  lt: { country: 'Lietuva', towns: ['Pagėgiai', 'Vilkyškiai'] },
  ru: { country: 'Россия', towns: ['Советск'] },
};
export const companies = new Map(
  stops.map((bay, index) => {
    const region = Object.values(regions).find((r) => r.towns.includes(bay.name));
    if (!region) {
      throw new Error('Missing region for ' + bay.name);
    }
    return [bay.key, { bay, index, region }];
  }),
);
