// SPS DEVKIT - localisation. t(key, fallback, vars)
// UI strings live in web/locales/<lang>.json (generated from the source by
// tools/extract-locale.mjs so English is always complete). The inline fallback keeps
// the UI readable if a translation file is missing a key.

let dict = {};

export function setDictionary(d) { dict = d && typeof d === 'object' ? d : {}; }

export function t(key, fallback, vars) {
  let s = Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : (fallback ?? key);
  if (vars) s = String(s).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  return s;
}

export async function loadLocale(lang) {
  const safe = /^[a-z]{2}(-[A-Z]{2})?$/.test(lang || '') ? lang : 'en';
  for (const code of [safe, 'en']) {
    try {
      const res = await fetch(`locales/${code}.json`);
      if (res.ok) { setDictionary(await res.json()); return code; }
    } catch { /* try next */ }
  }
  setDictionary({});
  return 'en';
}
