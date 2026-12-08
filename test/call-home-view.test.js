// A call to the indoor monitor (Call Home) carries no picture. The view must
// say it is the monitor, and must not show the entrance's still behind it,
// or the call looks like one with the entrance.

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

function card() {
  const instance = new Card();
  const signed = [];
  instance.setConfig({
    intercoms: [{ name: 'Front', camera: 'camera.front', call_home: 'camera.front_home', actions: [] }],
  });
  instance._hass = {
    language: 'it',
    states: {},
    entities: {},
    devices: {},
    callWS: async (msg) => {
      signed.push(msg.path);
      return { path: `${msg.path}?signed` };
    },
  };
  instance._lang = 'it';
  instance._render();
  signed.length = 0; // the still shown at rest
  instance._connect = () => {
    instance._session = { stop: () => {} };
  };
  instance._setState = () => {};
  return { instance, signed };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

test('a call to the indoor monitor says so and shows no entrance still', async () => {
  const { instance, signed } = card();
  instance._startCall('home');
  await flush();
  const root = instance.shadowRoot;
  assert.ok(root.querySelector('ha-card').classList.contains('home-call'));
  assert.equal(root.querySelector('.home-call-title').textContent, 'Monitor di casa');
  assert.deepEqual(signed, [], 'the entrance camera is not fetched');
  assert.equal(root.getElementById('video-area').style.backgroundImage, '');
});

test('a call to the entrance keeps its still and no monitor label', async () => {
  const { instance, signed } = card();
  instance._startCall('external');
  await flush();
  const root = instance.shadowRoot;
  assert.ok(!root.querySelector('ha-card').classList.contains('home-call'));
  assert.deepEqual(signed, ['/api/camera_proxy/camera.front']);
});

test('a still asked for at rest does not land on a call to the monitor', async () => {
  const { instance } = card();
  let resolveStill;
  instance._hass.callWS = () => new Promise((resolve) => (resolveStill = resolve));
  instance._loadPosterBackground(); // at rest
  instance._startCall('home');
  resolveStill({ path: '/api/camera_proxy/camera.front?signed' });
  await flush();
  assert.equal(instance.shadowRoot.getElementById('video-area').style.backgroundImage, '');
});

test('the monitor panel says when the monitor is on the line', async () => {
  const { instance } = card();
  delete instance._setState; // the card's own state handling
  instance._startCall('home');
  const sub = () => instance.shadowRoot.getElementById('home-call-sub').textContent;
  assert.equal(sub(), 'Chiamata al monitor in corso…');
  instance._setState('live');
  assert.equal(sub(), 'In linea · solo audio');
});

test('hanging up a call to the monitor clears the monitor view', async () => {
  const { instance } = card();
  instance._startCall('home');
  await flush();
  instance._hangUp();
  await flush();
  assert.ok(!instance.shadowRoot.querySelector('ha-card').classList.contains('home-call'));
});

test('nobody picking up the monitor is said as such, not as a fault', async () => {
  const { instance } = card();
  instance._startCall('home');
  instance._showError('Signaling timeout');
  assert.equal(instance.shadowRoot.getElementById('error-msg').textContent, 'Nessuna risposta dal monitor');
});

test('the monitor that stops ringing on its own was not answered either', async () => {
  const { instance } = card();
  instance._startCall('home');
  instance._showError('terminate');
  assert.equal(instance.shadowRoot.getElementById('error-msg').textContent, 'Nessuna risposta dal monitor');
});

test('once the monitor did not answer, only Dismiss is left, not a hang-up', async () => {
  const { instance } = card();
  instance._startCall('home');
  instance._showError('terminate');
  assert.ok(!instance.shadowRoot.querySelector('ha-card').classList.contains('home-call'));
});

test('an unanswered monitor shows no fault: neutral icon and an explanation', async () => {
  const { instance } = card();
  instance._startCall('home');
  instance._showError('terminate');
  const root = instance.shadowRoot;
  assert.ok(root.getElementById('error-overlay').classList.contains('unanswered'));
  assert.ok(!root.getElementById('connecting-overlay').classList.contains('visible'), 'no connecting rings left');
  assert.equal(
    root.getElementById('error-sub').textContent,
    'Il monitor di casa ha squillato, ma nessuno ha risposto.',
  );
});

test('the entrance not answering is still a device fault', async () => {
  const { instance } = card();
  instance._startCall('external');
  instance._showError('Signaling timeout');
  assert.match(instance.shadowRoot.getElementById('error-msg').textContent, /did not respond in time/);
  assert.ok(!instance.shadowRoot.getElementById('error-overlay').classList.contains('unanswered'));
});

test('the monitor hanging up closes the call on the card and says who ended it', async () => {
  const { instance } = card();
  const notices = [];
  instance._notify = (message) => notices.push(message);
  instance._startCall('home');
  const session = {
    state: 'closed',
    endedRemotely: true,
    micActive: false,
    stream: { getVideoTracks: () => [] },
    stop: () => {},
  };
  instance._session = session;
  instance.shadowRoot.getElementById('video').remove(); // no media in this stand-in
  instance._onCallState(session);
  assert.equal(instance._playing, false);
  assert.ok(!instance.shadowRoot.querySelector('ha-card').classList.contains('home-call'));
  assert.deepEqual(notices, ['Il monitor ha chiuso la chiamata.']);
});

test('a call to the monitor shows a red hang-up instead of the door actions', async () => {
  const { instance } = card();
  instance._config.intercoms[0].actions = [{ entity: 'lock.gate', service: 'lock.unlock' }];
  instance._render();
  const root = instance.shadowRoot;
  instance._startCall('home');
  assert.ok(root.querySelector('ha-card').classList.contains('home-call'));
  const hangUp = root.getElementById('home-hangup');
  assert.equal(hangUp.textContent.trim(), 'Riaggancia');
  hangUp.click();
  assert.equal(instance._playing, false);
  assert.ok(!root.querySelector('ha-card').classList.contains('home-call'), 'the door actions are back');
});
