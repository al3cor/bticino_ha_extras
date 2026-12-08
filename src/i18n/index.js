// Every text the cards show, one file per language (the languages of the
// BTicino Intercom integration, plus Turkish and Greek). Code asks for a text by
// section and key; a missing key falls back to English, then to the key itself.

import en from './en.js';
import it from './it.js';
import fr from './fr.js';
import es from './es.js';
import de from './de.js';
import pt from './pt.js';
import nl from './nl.js';
import pl from './pl.js';
import ro from './ro.js';
import ru from './ru.js';
import ja from './ja.js';
import zhHans from './zh-Hans.js';
import zhHant from './zh-Hant.js';
import hi from './hi.js';
import ar from './ar.js';
import tr from './tr.js';
import el from './el.js';

export const LANGUAGES = {
  en: en,
  it: it,
  fr: fr,
  es: es,
  de: de,
  pt: pt,
  nl: nl,
  pl: pl,
  ro: ro,
  ru: ru,
  ja: ja,
  'zh-Hans': zhHans,
  'zh-Hant': zhHant,
  hi: hi,
  ar: ar,
  tr: tr,
  el: el,
};

/** The language to use for a Home Assistant language code (e.g. it, pt-BR, zh-Hant, zh-TW). */
export function resolveLanguage(lang) {
  const code = String(lang || 'en');
  if (LANGUAGES[code]) return code;
  const [base, region = ''] = code.split('-');
  if (base.toLowerCase() === 'zh') {
    return ['hant', 'tw', 'hk', 'mo'].includes(region.toLowerCase()) ? 'zh-Hant' : 'zh-Hans';
  }
  return LANGUAGES[base.toLowerCase()] ? base.toLowerCase() : 'en';
}

/** A text of a section, with {name} placeholders filled from vars. */
export function translate(section, key, lang, vars) {
  const text = LANGUAGES[resolveLanguage(lang)]?.[section]?.[key] ?? en[section]?.[key] ?? key;
  return vars ? text.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match)) : text;
}
