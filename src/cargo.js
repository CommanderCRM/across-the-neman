import { language } from './language.js';
// Scenario weights per unit, including the tray when carrying bread.
export const cargoTypes = {
  mail: { body: 'van', kg: 15, units: ['мешок', 'мешка', 'мешков'] },
  milk: { body: 'tank', kg: 1.03, units: ['л', 'л', 'л'] },
  bread: { body: 'bread', kg: 10, units: ['лоток', 'лотка', 'лотков'] },
  empty: { body: 'bread', kg: 2, units: ['лоток', 'лотка', 'лотков'] },
};
const forms = new Intl.PluralRules('ru');
export function quantityLabel(type, n) {
  if (language === 'en') {
    const unit = type === 'mail' ? 'bag' : type === 'milk' ? 'L' : 'tray';
    return n.toLocaleString('en-US') + ' ' + unit + (n === 1 || unit === 'L' ? '' : 's');
  }
  const [one, few, many] = cargoTypes[type].units;
  return n.toLocaleString('ru-RU') + ' ' + { one, few, many }[forms.select(n)];
}
