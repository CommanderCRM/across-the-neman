// Display strings only. Keep route keys, vehicle IDs and physical signs unchanged.
import { english } from './english.js';

const storageKey = 'neman.language';
const listeners = new Set();
export let language = 'ru';

export function tr(source) {
  return language === 'en' ? (english[source] ?? source) : source;
}

export function onLanguageChange(refresh) {
  listeners.add(refresh);
}

export function bindLanguage() {
  try {
    if (localStorage.getItem(storageKey) === 'en') {
      language = 'en';
    }
  } catch {
    // Storage can be blocked on file URLs.
  }

  const selectors = document.querySelectorAll('[data-language]');
  const staticLabels = [...document.querySelectorAll('[data-en]')].map((element) => ({
    element,
    ru: element.textContent,
    en: element.dataset.en,
  }));

  function render() {
    document.documentElement.lang = language;
    for (const selector of selectors) {
      selector.value = language;
      selector.setAttribute('aria-label', tr('Язык'));
    }
    for (const label of staticLabels) {
      if (label.element.isConnected) {
        label.element.textContent = label[language];
      }
    }
    for (const element of document.querySelectorAll('[data-label]')) {
      element.setAttribute('aria-label', tr(element.dataset.label));
    }
    document.getElementById('pick').title = tr('Координаты точки · F4');
    for (const refresh of listeners) {
      refresh();
    }
  }
  for (const selector of selectors) {
    selector.onchange = () => {
      language = selector.value;
      try {
        localStorage.setItem(storageKey, language);
      } catch {
        // Keep the session language even without storage.
      }
      render();
      selector.blur();
    };
  }
  render();
}
