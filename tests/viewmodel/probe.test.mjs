import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFileSync} from 'node:fs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createViewmodelProbe} from '../../prototype/three-viewmodel-probe.mjs';

async function setup(t) {
  const bytes = readFileSync(new URL('../../prototype/assets/szd-kestrel-v7.glb', import.meta.url));
  const {scene: asset} = await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), ''
  );
  const events = new Map();
  const calls = {renders: 0, disposed: 0, removed: 0, sizes: []};
  const canvas = {
    style: {},
    setAttribute() {},
    addEventListener: (name, fn) => events.set(name, fn),
    removeEventListener: name => events.delete(name),
    remove: () => calls.removed++
  };
  const worldCanvas = {
    width: 1920, height: 1080,
    insertAdjacentElement(where, element) {
      assert.equal(where, 'afterend');
      assert.equal(element, canvas);
    }
  };
  const oldDoc = globalThis.document;
  t.after(() => { globalThis.document = oldDoc; });
  globalThis.document = {createElement: () => canvas};
  class WebGLRenderer {
    setClearColor(color, alpha) { assert.equal(alpha, 0); }
    setSize(w, h) { calls.sizes.push([w, h]); }
    render(scene, camera) {
      calls.renders++;
      calls.aspect = camera.aspect;
      calls.scene = scene;
    }
    getContext() { return {isContextLost: () => false}; }
    dispose() { calls.disposed++; }
  }
  return {opts: {THREE: {...THREE, WebGLRenderer}, worldCanvas, asset}, canvas, calls, events};
}

const pose = {
  matrix: new THREE.Matrix4().makeTranslation(0.2, -0.2, -0.62).elements,
  aspect: 16 / 9, reloadProgress: 0, flash: false, ads: 0, legacySightY: 0.132, legacyAimZ: -0.19
};

test('renders the supplied pose and resizes only when world backing dimensions change', async t => {
  const {opts, canvas, calls} = await setup(t);
  const probe = createViewmodelProbe(opts);
  t.after(() => probe.dispose());
  assert.equal(canvas.style.display, 'none');
  assert.equal(probe.render(pose), true);
  assert.equal(canvas.style.display, 'block');
  assert.deepEqual(calls.scene.children.find(child => child.isGroup).matrix.elements, pose.matrix);
  assert.equal(probe.render(pose), true);
  assert.deepEqual(calls.sizes, [[1920, 1080]]);
  opts.worldCanvas.width = 720;
  opts.worldCanvas.height = 720;
  probe.render({...pose, aspect: 1});
  assert.deepEqual(calls.sizes, [[1920, 1080], [720, 720]]);
  assert.equal(calls.aspect, 1);
  probe.render({...pose, ads: 1, matrix: new THREE.Matrix4()
    .compose(new THREE.Vector3(0, -0.75 * pose.legacySightY, pose.legacyAimZ),
      new THREE.Quaternion(), new THREE.Vector3(0.75, 0.75, 0.75)).elements});
  const point = opts.asset.getObjectByName('Sight').getWorldPosition(new THREE.Vector3());
  assert.ok(Math.abs(point.x) < 1e-6 && Math.abs(point.y) < 1e-6 && point.z < 0);
});

test('hides on context loss, resumes after a successful frame, and disposes once', async t => {
  const {opts, canvas, calls, events} = await setup(t);
  const probe = createViewmodelProbe(opts);
  assert.equal(probe.render(pose), true);
  let prevented = false;
  events.get('webglcontextlost')({preventDefault() { prevented = true; }});
  assert.equal(prevented, true);
  assert.equal(canvas.style.display, 'none');
  assert.equal(probe.render(pose), false);
  assert.equal(calls.renders, 1);
  events.get('webglcontextrestored')();
  assert.equal(canvas.style.display, 'none');
  assert.equal(probe.render(pose), true);
  probe.hide();
  assert.equal(canvas.style.display, 'none');
  probe.dispose();
  probe.dispose();
  assert.equal(probe.render(pose), false);
  assert.equal(calls.disposed, 1);
  assert.equal(calls.removed, 1);
  assert.equal(events.size, 0);
});

test('renderer initialization failure removes the canvas', async t => {
  const {opts, calls} = await setup(t);
  opts.THREE.WebGLRenderer = class {
    constructor() { throw new Error('WebGL unavailable'); }
  };
  assert.throws(() => createViewmodelProbe(opts), /WebGL unavailable/);
  assert.equal(calls.removed, 1);
});

test('reload pairs the hand and magazine travel and returns to the grip when cancelled', async t => {
  const {opts} = await setup(t);
  const probe = createViewmodelProbe(opts);
  t.after(() => probe.dispose());
  const magazine = opts.asset.getObjectByName('Magazine');
  const hand = opts.asset.getObjectByName('wrist_L');
  const elbow = opts.asset.getObjectByName('elbow_L');
  const thumb = opts.asset.getObjectByName('thumb_3_L');
  const extended = thumb.quaternion.clone();
  probe.render(pose);
  assert.ok(thumb.quaternion.angleTo(extended) > 0.15);
  const thumbRest = thumb.quaternion.clone();
  const elbowRest = elbow.position.clone();
  const magRest = magazine.position.clone();
  const handRest = hand.position.clone();
  probe.render({...pose, reloadProgress: 0.23});
  const reached = hand.position.clone();
  assert.ok(thumb.quaternion.angleTo(thumbRest) > 0.02);
  probe.render({...pose, reloadProgress: 0.45});
  assert.ok(magazine.position.y < magRest.y - 0.25);
  assert.ok(elbow.position.distanceTo(elbowRest) > .05);
  assert.ok(hand.position.clone().sub(reached).distanceTo(magazine.position.clone().sub(magRest)) < 1e-6);
  probe.render({...pose, reloadProgress: 0.5});
  assert.equal(magazine.visible, false);
  probe.render({...pose, reloadProgress: 0.81});
  assert.equal(magazine.visible, true);
  assert.ok(magazine.position.distanceTo(magRest) < 1e-6);
  probe.render(pose);
  assert.ok(hand.position.distanceTo(handRest) < 1e-6);
  assert.ok(elbow.position.distanceTo(elbowRest) < 1e-6);
  assert.ok(thumb.quaternion.angleTo(thumbRest) < 1e-3);
});

test('the continuous support sleeve deforms across aim and reload and returns to idle', async t => {
  const {opts, calls} = await setup(t);
  const probe = createViewmodelProbe(opts);
  t.after(() => probe.dispose());
  probe.render(pose);
  const sleeve = calls.scene.getObjectByName('KestrelSupportSleeve');
  const positions = sleeve.geometry.getAttribute('position').array;
  const idle = positions.slice();
  for (const foregrip of [true, false]) {
    for (const [ads, reloadProgress] of [[.5, 0], [1, 0], [0, .23], [0, .45], [0, .85]]) {
      assert.ok(probe.render({...pose, foregrip, ads, reloadProgress}));
      assert.equal(sleeve.geometry.getAttribute('position').array, positions);
      assert.ok(positions.every(Number.isFinite));
      assert.ok(sleeve.geometry.getAttribute('normal').array.every(Number.isFinite));
      assert.ok(positions.some((value, i) => Math.abs(value - idle[i]) > .01));
    }
  }
  probe.render(pose);
  assert.deepEqual(positions, idle);
});

test('bare handguard fingers wrap below the model and restore the foregrip pose on switch', async t => {
  const {opts} = await setup(t);
  const probe = createViewmodelProbe(opts);
  t.after(() => probe.dispose());
  const names = ['index', 'middle', 'ring', 'pinky'];
  const tips = names.map(name => opts.asset.getObjectByName(name + '_3_L'));
  probe.render({...pose, foregrip: true});
  const wrist = opts.asset.getObjectByName('wrist_L');
  const foregripTurn = wrist.quaternion.clone();
  probe.render({...pose, foregrip: false});
  opts.asset.updateWorldMatrix(true, true);

  for (const [i, tip] of tips.entries()) {
    const pad = opts.asset.worldToLocal(tip.localToWorld(new THREE.Vector3(0, .02, 0)));
    assert.ok(pad.y < -.020 && pad.y > -.045, names[i] + ' pad sits against the underside');
    assert.ok(Math.abs(pad.x) < .046, names[i] + ' pad reaches under the handguard');
  }
  const thumb = opts.asset.getObjectByName('thumb_3_L');
  const thumbPad = opts.asset.worldToLocal(thumb.localToWorld(new THREE.Vector3(0, .02, 0)));
  assert.ok(thumbPad.x < -.046 && thumbPad.x > -.064, 'thumb pad stays along the near side');
  probe.render({...pose, foregrip: false, reloadProgress: .45});
  probe.render({...pose, foregrip: true});
  assert.ok(wrist.quaternion.angleTo(foregripTurn) < .001);
});

test('replacement gloves follow the existing joints and retain their mesh buffers', async t => {
  const {opts} = await setup(t);
  const probe = createViewmodelProbe(opts);
  t.after(() => probe.dispose());
  const support = opts.asset.getObjectByName('KestrelSupportGlove');
  const firing = opts.asset.getObjectByName('KestrelFiringGlove');
  assert.equal(support.children.length, 7);
  assert.equal(firing.children.length, 7);
  assert.equal(opts.asset.getObjectByName('Sphere').visible, false);
  assert.equal(opts.asset.getObjectByName('Sphere020').visible, false);

  const supportFinger = support.children[2].geometry.getAttribute('position');
  const firingFinger = firing.children[2].geometry.getAttribute('position').array.slice();
  probe.render({...pose, foregrip: false});
  const resting = supportFinger.array.slice();
  probe.render({...pose, foregrip: false, reloadProgress: .45});
  assert.ok(supportFinger.array.every(Number.isFinite));
  assert.ok(supportFinger.array.some((coordinate, i) => Math.abs(coordinate - resting[i]) > .005));
  probe.render({...pose, foregrip: false});
  assert.equal(support.children[2].geometry.getAttribute('position'), supportFinger);
  supportFinger.array.forEach((coordinate, i) => assert.ok(Math.abs(coordinate - resting[i]) < 1e-6));
  assert.deepEqual(firing.children[2].geometry.getAttribute('position').array, firingFinger);
});
