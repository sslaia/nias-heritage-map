const dictionaries = {};
let currentLang = 'en';

export async function loadTranslations() {
  const langs = ['en', 'id', 'nia'];
  await Promise.all(
    langs.map(async (lang) => {
      const res = await fetch(`./i18n/${lang}.json`);
      dictionaries[lang] = await res.json();
    })
  );
}

export function getLang() {
  return currentLang;
}

export function setLang(lang) {
  if (dictionaries[lang]) {
    currentLang = lang;
    document.documentElement.lang = lang === 'nia' ? 'nia' : lang;
  }
}

export function t(key, vars = {}) {
  const dict = dictionaries[currentLang] || dictionaries.en || {};
  let text = dict[key] ?? dictionaries.en?.[key] ?? key;
  for (const [k, v] of Object.entries(vars)) {
    text = text.replaceAll(`{${k}}`, String(v));
  }
  return text;
}

/**
 * Resolve a localized field object like { en: "...", id: "...", nia: "..." }.
 */
export function pickLang(obj, lang = currentLang) {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  return obj[lang] || obj.id || obj.en || Object.values(obj)[0] || '';
}
