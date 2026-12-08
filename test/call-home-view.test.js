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
  instance._connect = () => {
    instance._session = { stop: () => {} };
  };
  instance._setState = () => {};
  return { instance, signed };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
// the media panel's closing transition, after which it is emptied
const panelClosed = () => new Promise((resolve) => setTimeout(resolve, 400));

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

test('no entrance still is asked for at rest', async () => {
  const { instance, signed } = card();
  instance._loadPosterBackground();
  await flush();
  assert.deepEqual(signed, []);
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
  await panelClosed();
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

test('once the monitor did not answer, Dismiss takes the place of the actions', async () => {
  const { instance } = card();
  instance._startCall('home');
  instance._showError('terminate');
  const root = instance.shadowRoot;
  const haCard = root.querySelector('ha-card');
  assert.ok(!haCard.classList.contains('home-call'), 'no hang-up left');
  assert.ok(haCard.classList.contains('home-ended'));
  assert.ok(haCard.classList.contains('bar-close'));
  root.getElementById('home-close').click();
  assert.equal(instance._playing, false);
  assert.ok(!haCard.classList.contains('bar-close'), 'the actions are back at once');
  assert.ok(haCard.classList.contains('home-ended'), 'the panel closes showing the missed call');
  assert.ok(root.getElementById('error-overlay').classList.contains('visible'));
  await panelClosed();
  assert.ok(!haCard.classList.contains('home-ended'), 'back to the card at rest, with its actions');
  assert.ok(!root.getElementById('error-overlay').classList.contains('visible'));
  assert.ok(!haCard.classList.contains('expanded'));
});

test('a hang-up does not load the entrance still while the panel closes', async () => {
  const { instance, signed } = card();
  instance._startCall('home');
  instance._hangUp();
  await flush();
  assert.deepEqual(signed, []);
  assert.equal(instance.shadowRoot.getElementById('video-area').style.backgroundImage, '');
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
  assert.match(instance.shadowRoot.getElementById('error-msg').textContent, /non ha risposto in tempo/);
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
  await panelClosed();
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
  assert.ok(root.querySelector('ha-card').classList.contains('bar-hangup'));
  hangUp.click();
  assert.equal(instance._playing, false);
  assert.ok(!root.querySelector('ha-card').classList.contains('bar-hangup'), 'the door actions are back at once');
  assert.ok(root.querySelector('ha-card').classList.contains('home-call'), 'while the panel closes as it was');
  await panelClosed();
  assert.ok(!root.querySelector('ha-card').classList.contains('home-call'));
});

test('a new call while the panel still closes gets an emptied panel', async () => {
  const { instance } = card();
  instance._startCall('home');
  instance._showError('terminate');
  instance._dismissError();
  instance._startCall('external');
  const root = instance.shadowRoot;
  assert.ok(!root.getElementById('error-overlay').classList.contains('visible'));
  assert.ok(!root.querySelector('ha-card').classList.contains('home-ended'));
  await panelClosed();
  assert.ok(root.querySelector('ha-card').classList.contains('expanded'), 'the late reset leaves the new call alone');
});

test('the monitor panel keeps its last words while it closes', async () => {
  const { instance } = card();
  delete instance._setState;
  instance._startCall('home');
  instance._setState('live');
  instance._hangUp();
  assert.equal(instance.shadowRoot.getElementById('home-call-sub').textContent, 'In linea · solo audio');
});
