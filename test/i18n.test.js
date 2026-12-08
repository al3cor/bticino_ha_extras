// Every text the cards show comes from src/i18n/<language>.js. Each language
// must have every text English has, and no text English does not have, so a
// missing translation is caught here instead of showing up in English.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { LANGUAGES, resolveLanguage, translate } from '../src/i18n/index.js';

const en = LANGUAGES.en;
const keys = (language) =>
  Object.entries(language).flatMap(([section, texts]) => Object.keys(texts).map((key) => `${section}.${key}`));
const placeholders = (text) => [...String(text).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

test('the integration languages, plus Turkish and Greek, are all there', () => {
  assert.deepEqual(
    Object.keys(LANGUAGES).sort(),
    [
      'ar',
      'de',
      'el',
      'en',
      'es',
      'fr',
      'hi',
      'it',
      'ja',
      'nl',
      'pl',
      'pt',
      'ro',
      'ru',
      'tr',
      'zh-Hans',
      'zh-Hant',
    ].sort(),
  );
});

for (const [code, language] of Object.entries(LANGUAGES)) {
  if (code === 'en') continue;
  test(`${code} has every English text and no other`, () => {
    const have = new Set(keys(language));
    const want = new Set(keys(en));
    assert.deepEqual(
      [...want].filter((k) => !have.has(k)),
      [],
      'missing',
    );
    assert.deepEqual(
      [...have].filter((k) => !want.has(k)),
      [],
      'unknown',
    );
  });
  test(`${code} keeps the placeholders and the markup of English`, () => {
    for (const [section, texts] of Object.entries(en)) {
      for (const [key, text] of Object.entries(texts)) {
        const own = language[section]?.[key];
        if (own === undefined) continue;
        assert.deepEqual(placeholders(own), placeholders(text), `${section}.${key}`);
        assert.equal((own.match(/<b>/g) || []).length, (text.match(/<b>/g) || []).length, `${section}.${key}`);
      }
    }
  });
}

test('Home Assistant language codes find their language', () => {
  assert.equal(resolveLanguage('it'), 'it');
  assert.equal(resolveLanguage('pt-BR'), 'pt');
  assert.equal(resolveLanguage('zh-Hans'), 'zh-Hans');
  assert.equal(resolveLanguage('zh-Hant'), 'zh-Hant');
  assert.equal(resolveLanguage('zh-TW'), 'zh-Hant');
  assert.equal(resolveLanguage('en-GB'), 'en');
  assert.equal(resolveLanguage('sv'), 'en', 'a language without texts falls back to English');
  assert.equal(translate('editor', 'intercom_n', 'it', { n: 2 }), 'Citofono 2');
});

test('the cards hold no text of their own: every label goes through src/i18n', () => {
  const dir = path.resolve('src');
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.js'))) {
    const source = readFileSync(path.join(dir, file), 'utf8');
    const found = [...source.matchAll(/(?:title|label|placeholder)="([A-Z][a-z][^"$]*)"/g)].map((m) => m[1]);
    assert.deepEqual(found, [], `${file} shows text that is not translated`);
  }
});
