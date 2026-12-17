// The entrance still behind a call (the poster) is signed once per call.
// Every hass update (any entity changing, often several a second) used to sign
// it again: the URL changed each second, the browser dropped the background and
// downloaded it again, and the still blinked while the call was connecting.
// (upstream issue k-the-hidden-hero/bticino_ha_extras#22)

import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Window } from 'happy-dom';

const window = new Window({ url: 'https://ha.example.test/' });
for (const key of ['document', 'customElements', 'HTMLElement', 'CustomEvent', 'Event', 'Node']) {
  globalThis[key] = window[key];
}
globalThis.window = window;
Object.defineProperty(globalThis, 'navigator', { value: window.navigator, configurable: true });
globalThis.history = window.history;

await import(pathToFileURL(process.env.CARD_FILE || path.resolve('src/bticino-intercom-card.js')).href);
const Card = window.customElements.get('bticino-intercom-card');

function card({ preload = async () => {} } = {}) {
  const instance = new Card();
  const signed = [];
  let n = 0;
  instance.setConfig({
    intercoms: [
      { name: 'Front', camera: 'camera.front', actions: [] },
      { name: 'Back', camera: 'camera.back', actions: [] },
    ],
  });
  instance._hass = {
    language: 'it',
    states: {},
    entities: {},
    devices: {},
    callWS: async (msg) => {
      signed.push(msg.path);
      n += 1;
      return { path: `${msg.path}?authSig=${n}` };
    },
  };
  instance._lang = 'it';
  instance._render();
  instance._connect = () => {
    instance._session = { stop: () => {} };
  };
  instance._setState = () => {};
  instance._preloadPoster = preload;
  return { instance, signed };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const background = (instance) => instance.shadowRoot.getElementById('video-area').style.backgroundImage;

test('hass updates during a call do not sign the still again', async () => {
  const { instance, signed } = card();
  instance._startCall('external');
  await flush();
  assert.match(background(instance), /authSig=1/);
  for (let i = 0; i < 20; i += 1) instance._updateIdleOverlay();
  await flush();
  assert.deepEqual(signed, ['/api/camera_proxy/camera.front']);
  assert.match(background(instance), /authSig=1/, 'the background is not swapped');
});

test('only one signing request is in flight at a time', async () => {
  const { instance, signed } = card();
  instance._startCall('external');
  instance._updateIdleOverlay();
  instance._updateIdleOverlay();
  await flush();
  assert.equal(signed.length, 1);
});

test('the background is swapped only once the new still has loaded', async () => {
  let release;
  const { instance } = card({ preload: () => new Promise((resolve) => (release = resolve)) });
  instance._startCall('external');
  await flush();
  assert.equal(background(instance), '', 'nothing shown before the still has loaded');
  release();
  await flush();
  assert.match(background(instance), /authSig=1/);
});

test('a still that fails to load keeps what was shown', async () => {
  let fail = false;
  const { instance } = card({ preload: async () => (fail ? Promise.reject(new Error('404')) : undefined) });
  instance._startCall('external');
  await flush();
  assert.match(background(instance), /authSig=1/);
  fail = true;
  instance._posterSigned.at -= 10 * 60 * 1000; // an old signature: signed again
  instance._updateIdleOverlay();
  await flush();
  assert.match(background(instance), /authSig=1/);
});

test('a signature about to expire is renewed', async () => {
  const { instance, signed } = card();
  instance._startCall('external');
  await flush();
  instance._posterSigned.at -= 250 * 1000;
  instance._updateIdleOverlay();
  await flush();
  assert.equal(signed.length, 2);
  assert.match(background(instance), /authSig=2/);
});

test('a new call signs a fresh still', async () => {
  const { instance, signed } = card();
  instance._startCall('external');
  await flush();
  instance._hangUp();
  instance._startCall('external');
  await flush();
  assert.equal(signed.length, 2);
  assert.match(background(instance), /authSig=2/);
});

test('switching to another entrance signs its own camera', async () => {
  const { instance, signed } = card();
  instance._startCall('external');
  await flush();
  instance._activeIndex = 1;
  instance._updateIdleOverlay();
  await flush();
  assert.deepEqual(signed, ['/api/camera_proxy/camera.front', '/api/camera_proxy/camera.back']);
});

test('a still signed before a hang-up does not land on the card at rest', async () => {
  let release;
  const { instance } = card({ preload: () => new Promise((resolve) => (release = resolve)) });
  instance._startCall('external');
  await flush();
  instance._hangUp();
  release();
  await flush();
  assert.equal(background(instance), '');
});
