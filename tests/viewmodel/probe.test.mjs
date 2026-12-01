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
  assert.ok(elbow.position.distanceTo(elbowRest) < 1e-6);
  assert.ok(hand.position.clone().sub(reached).distanceTo(magazine.position.clone().sub(magRest)) < 1e-6);
  probe.render({...pose, reloadProgress: 0.5});
  assert.equal(magazine.visible, false);
  probe.render({...pose, reloadProgress: 0.81});
  assert.equal(magazine.visible, true);
  assert.ok(magazine.position.distanceTo(magRest) < 1e-6);
  probe.render(pose);
  assert.ok(hand.position.distanceTo(handRest) < 1e-6);
  assert.ok(thumb.quaternion.angleTo(thumbRest) < 1e-3);
});

test('sidearm asset: required anchors, weapon id, and a light triangle budget', async () => {
  const bytes = readFileSync(new URL('../../prototype/assets/szd-sidearm-p9.glb', import.meta.url));
  const {scene} = await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), ''
  );
  for (const name of ['Sidearm', 'Sight', 'SightFront', 'Muzzle', 'MagazineRig', 'Magazine']) {
    assert.ok(scene.getObjectByName(name), `missing node ${name}`);
  }
  assert.equal(scene.userData.weapon, 'pis');
  let triangles = 0;
  scene.traverse(o => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  assert.ok(triangles > 0 && triangles < 2000, `triangles ${triangles}`);
  assert.ok(bytes.length < 150 * 1024, `size ${bytes.length}`);
});

test('preview packaging copies the sidearm asset', () => {
  assert.match(readFileSync(new URL('../../deploy.sh', import.meta.url), 'utf8'), /szd-sidearm-p9\.glb dist\/viewmodel\//);
});

test('Hornet asset: required anchors, weapon id, magazine extras, and a light budget', async () => {
  const bytes = readFileSync(new URL('../../prototype/assets/szd-hornet-smg.glb', import.meta.url));
  const {scene} = await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), ''
  );
  for (const name of ['Hornet', 'Sight', 'SightFront', 'Muzzle', 'MagazineRig', 'Magazine', 'MagazineBody']) {
    assert.ok(scene.getObjectByName(name), `missing node ${name}`);
  }
  assert.equal(scene.userData.weapon, 'smg');
  assert.deepEqual(scene.userData.magazine, [0.24, 0.36]);
  assert.ok(scene.getObjectByName('Sight').position.y > scene.getObjectByName('Muzzle').position.y);
  let triangles = 0;
  scene.traverse(o => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  assert.ok(triangles > 0 && triangles < 3000, `triangles ${triangles}`);
  assert.ok(bytes.length < 250 * 1024, `size ${bytes.length}`);
});

test('preview packaging copies the Hornet asset', () => {
  assert.match(readFileSync(new URL('../../deploy.sh', import.meta.url), 'utf8'), /szd-hornet-smg\.glb dist\/viewmodel\//);
});

test('Breacher carries the shell in the support hand and restores the shared arm rig on switch', async t => {
  const {opts, calls} = await setup(t);
  const bytes = readFileSync(new URL('../../prototype/assets/szd-breacher.glb', import.meta.url));
  const {scene: shotgun} = await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), ''
  );
  const muzzle = shotgun.getObjectByName('Muzzle');
  const front = shotgun.getObjectByName('SightFront');
  const rear = shotgun.getObjectByName('Sight');
  assert.equal(rear.position.y, front.position.y);
  assert.ok(muzzle.position.z < front.position.z && front.position.z < rear.position.z);
  const shell = shotgun.getObjectByName('ShellRig');
  const probe = createViewmodelProbe({...opts, shotgun});
  t.after(() => probe.dispose());
  assert.ok(probe.hasBreacher);
  const equipped = {...pose, weapon: 'sg', reloadRounds: 2, matrix: new THREE.Matrix4()
    .makeScale(.75, .75, .75).setPosition(.2, -.2, -.62).elements};
  const wrist = opts.asset.getObjectByName('wrist_L');
  const elbow = opts.asset.getObjectByName('elbow_L');
  const originalElbow = elbow.position.clone();
  assert.ok(probe.render(equipped));
  assert.equal(shell.visible, false);
  assert.ok(opts.asset.visible);
  assert.equal(opts.asset.getObjectByName('Rifle').visible, false);
  assert.ok(elbow.position.distanceTo(originalElbow) > .05);
  const forearm = calls.scene.getObjectByName('BreacherSupportForearm');
  const visibleElbow = calls.scene.getObjectByName('BreacherSupportElbow');
  const originalSleeve = opts.asset.getObjectByName('Woven_sleeve_L');
  const sleeveAxis = new THREE.Vector3(0, 1, 0);
  const checkForearm = () => {
    assert.equal(forearm.visible, true);
    assert.equal(originalSleeve.visible, false);
    const axis = sleeveAxis.clone().applyQuaternion(forearm.quaternion);
    assert.ok(axis.dot(forearm.position.clone().sub(elbow.position).normalize()) > .999);
  };
  checkForearm();
  assert.equal(visibleElbow.visible, true);
  assert.ok(visibleElbow.position.distanceTo(elbow.position) < 1e-6);
  const camera = new THREE.PerspectiveCamera(60, pose.aspect, .02, 10);
  const projectedElbow = elbow.position.clone().applyMatrix4(new THREE.Matrix4().fromArray(equipped.matrix)).project(camera);
  assert.ok(projectedElbow.y > -1 && projectedElbow.y < -.55);
  const handSpace = () => shell.position.clone().sub(wrist.position).applyQuaternion(wrist.quaternion.clone().invert());
  probe.render({...equipped, reloadProgress: .25});
  assert.ok(shell.visible);
  const start = shell.position.clone();
  const fingers = handSpace();
  probe.render({...equipped, reloadProgress: .40, viewmodelRoll: -1});
  assert.ok(shell.visible);
  checkForearm();
  assert.ok(shell.position.y > start.y && shell.position.z < start.z);
  assert.ok(handSpace().distanceTo(fingers) < 1e-6);
  probe.render({...equipped, reloadProgress: .49});
  assert.equal(shell.visible, false);
  probe.render({...equipped, reloadProgress: .57});
  assert.ok(shell.visible);
  probe.render({...equipped, reloadProgress: .95});
  assert.equal(shell.visible, false);
  assert.ok(calls.scene.getObjectByName('Breacher').visible);
  probe.render({...pose, weapon: 'ar'});
  assert.equal(shotgun.visible, false);
  assert.ok(opts.asset.getObjectByName('Rifle').visible);
  assert.ok(elbow.position.distanceTo(originalElbow) < 1e-6);
  assert.equal(forearm.visible, false);
  assert.equal(visibleElbow.visible, false);
  assert.equal(originalSleeve.visible, true);
});
