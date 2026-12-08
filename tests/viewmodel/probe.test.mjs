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

async function loadScene(file) {
  const bytes = readFileSync(new URL(`../../prototype/assets/${file}`, import.meta.url));
  return (await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '')).scene;
}
const triangleCount = scene => {
  let n = 0;
  scene.traverse(o => { if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  return n;
};

test('Longshot asset: anchors, weapon id, magazine extras, scope on the aiming line, light budget', async () => {
  const scene = await loadScene('szd-longshot-dmr.glb');
  for (const name of ['Longshot', 'Sight', 'SightFront', 'Muzzle', 'MagazineRig', 'Magazine', 'MagazineBody', 'MagazinePlate']) {
    assert.ok(scene.getObjectByName(name), `missing node ${name}`);
  }
  assert.equal(scene.userData.weapon, 'dmr');
  assert.deepEqual(scene.userData.magazine, [0.10, 0.17]);
  const sight = scene.getObjectByName('Sight'), front = scene.getObjectByName('SightFront'), muzzle = scene.getObjectByName('Muzzle');
  assert.equal(sight.position.y, front.position.y);                       // one aiming line through the scope
  assert.ok(muzzle.position.z < front.position.z && front.position.z < sight.position.z);
  assert.ok(Math.abs(sight.position.y - 0.145) < 1e-6);                   // the legacy dmr sightY
  const triangles = triangleCount(scene);
  assert.ok(triangles > 0 && triangles < 6000, `triangles ${triangles}`);
  assert.ok(readFileSync(new URL('../../prototype/assets/szd-longshot-dmr.glb', import.meta.url)).length < 400 * 1024);
});

for (const [file, id, root, tool, tris] of [['szd-vector-marksman.glb', 'dmr2', 'Vector', 'vector_marksman.py', 6000],
  ['szd-halberd-50.glb', 'snp2', 'Halberd', 'halberd_50.py', 7000]]) {
  test(`${root} asset: anchors, weapon id, magazine extras, scope on the aiming line, budget, packaging and generator`, async () => {
    const scene = await loadScene(file);
    for (const name of [root, 'Sight', 'SightFront', 'Muzzle', 'MagazineRig', 'Magazine', 'MagazineBody', 'MagazinePlate']) {
      assert.ok(scene.getObjectByName(name), `missing node ${name}`);
    }
    assert.equal(scene.userData.weapon, id);
    assert.equal(scene.userData.magazine.length, 2);
    const sight = scene.getObjectByName('Sight'), front = scene.getObjectByName('SightFront'), muzzle = scene.getObjectByName('Muzzle');
    assert.equal(sight.position.y, front.position.y);
    assert.ok(muzzle.position.z < front.position.z && front.position.z < sight.position.z);
    assert.ok(Math.abs(sight.position.y - 0.145) < 1e-6);
    assert.ok(triangleCount(scene) < tris);
    assert.match(readFileSync(new URL('../../deploy.sh', import.meta.url), 'utf8'), new RegExp(`${file.replace('.', '\\.')} dist/viewmodel/`));
    assert.ok(readFileSync(new URL(`../../tools/viewmodel/${tool}`, import.meta.url), 'utf8').includes(file));
  });
}

test('each scoped rifle is its own silhouette: distinct bounds and a different scope', async () => {
  const boxes = [];
  for (const file of ['szd-longshot-dmr.glb', 'szd-vector-marksman.glb', 'szd-halberd-50.glb']) {
    const scene = await loadScene(file);
    boxes.push(new THREE.Box3().setFromObject(scene));
  }
  const key = box => [box.min.z, box.max.z, box.min.y, box.max.y].map(v => v.toFixed(2)).join();
  assert.equal(new Set(boxes.map(key)).size, 3);
  assert.ok(boxes[2].min.z < boxes[0].min.z - .1, 'the Halberd is longer than the Longshot');
});

test('preview packaging copies the Longshot asset and the generator is kept with it', () => {
  assert.match(readFileSync(new URL('../../deploy.sh', import.meta.url), 'utf8'), /szd-longshot-dmr\.glb dist\/viewmodel\//);
  assert.ok(readFileSync(new URL('../../tools/viewmodel/longshot_dmr.py', import.meta.url), 'utf8').includes('szd-longshot-dmr.glb'));
});

test('Longshot: straight forearm, hand on the fore-end at idle, and on the magazine whenever it is drawn', async t => {
  const {opts, calls, canvas} = await setup(t);
  const longshot = await loadScene('szd-longshot-dmr.glb');
  const probe = createViewmodelProbe({...opts, scoped: {dmr: longshot}});
  t.after(() => probe.dispose());
  assert.ok(probe.hasLongshot);
  assert.equal(probe.hasBreacher, false);
  const wrist = opts.asset.getObjectByName('wrist_L');
  const elbow = opts.asset.getObjectByName('elbow_L');
  let forearm;
  const magazine = longshot.getObjectByName('Magazine');
  const rig = longshot.getObjectByName('MagazineRig');
  const gunMatrix = new THREE.Matrix4().makeScale(.75, .75, .75).setPosition(.2, -.2, -.62).elements;
  const at = (reloadProgress, extra = {}) => ({...pose, weapon: 'dmr', matrix: gunMatrix, reloadProgress, ...extra});
  const up = new THREE.Vector3(0, 1, 0);
  const magazineCentre = () => magazine.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, -.05, 0));
  const lens = new THREE.Vector3();

  assert.ok(probe.render(at(0)));
  forearm = calls.scene.getObjectByName('BreacherSupportForearm');
  assert.equal(longshot.visible, true);
  assert.equal(forearm.visible, true);
  assert.equal(opts.asset.getObjectByName('Rifle').visible, false);
  // idle: the support wrist sits under the fore-end (z -.3 .. -.6, y of its underside about -.03)
  assert.ok(wrist.position.z < -.3 && wrist.position.z > -.6 && Math.abs(wrist.position.y + .078) < .03, wrist.position.toArray().join());

  for (const [label, p, extra] of [['idle', 0, {}], ['ads', 0, {ads: 1}], ['reaching', .12], ['pulling', .27], ['at pouch', .42],
    ['returning', .52], ['inserting', .7], ['releasing', .86], ['rolled', .4, {viewmodelRoll: .6}]]) {
    assert.ok(probe.render(at(p, extra)), label);
    const axis = up.clone().applyQuaternion(forearm.quaternion);
    const cuffToElbow = forearm.position.clone().sub(elbow.position).normalize();
    assert.ok(axis.dot(cuffToElbow) > .999, `${label}: forearm is one straight segment between the cuff and the elbow`);
    const visibleElbow = calls.scene.getObjectByName('BreacherSupportElbow');
    assert.ok(visibleElbow.position.distanceTo(elbow.position) < 1e-6, `${label}: visible elbow sits on the joint`);
    const upper = calls.scene.getObjectByName('BreacherSupportElbow');
    assert.ok(upper.visible);
    // a magazine that is drawn is held by the hand through the whole reload
    if (p >= .22 && p <= .8 && magazine.visible) {
      const hand = wrist.getWorldPosition(lens);
      assert.ok(hand.distanceTo(magazineCentre()) < .12, `${label}: hand ${hand.distanceTo(magazineCentre()).toFixed(3)} from magazine`);
    }
  }
  // the magazine is hidden only while the hand is away fetching the new one
  probe.render(at(.42));
  assert.equal(magazine.visible, false);
  probe.render(at(.7));
  assert.equal(magazine.visible, true);
  assert.ok(rig.position.y < 0 || probe.render(at(.7)));
  // back to the fore-end once the reload is done
  probe.render(at(0));
  assert.ok(Math.abs(wrist.position.y + .078) < .03);
  // the full-screen scope fades the model under its overlay; the fade is released afterwards
  probe.render(at(0, {fade: .4}));
  assert.equal(canvas.style.opacity, '0.4');
  probe.render(at(0, {fade: 1}));
  assert.equal(canvas.style.opacity, '');
});

test('Vector Marksman and Halberd: the shared arm rig keeps a straight forearm and a hand on the magazine', async t => {
  const {opts, calls} = await setup(t);
  const vector = await loadScene('szd-vector-marksman.glb');
  const halberd = await loadScene('szd-halberd-50.glb');
  const probe = createViewmodelProbe({...opts, scoped: {dmr2: vector, snp2: halberd}});
  t.after(() => probe.dispose());
  assert.ok(probe.hasScoped('dmr2') && probe.hasScoped('snp2') && !probe.hasScoped('dmr'));
  const wrist = opts.asset.getObjectByName('wrist_L'), elbow = opts.asset.getObjectByName('elbow_L');
  const matrix = new THREE.Matrix4().makeScale(.75, .75, .75).setPosition(.2, -.2, -.62).elements;
  const up = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3();
  for (const [id, gun] of [['dmr2', vector], ['snp2', halberd]]) {
    const magazine = gun.getObjectByName('Magazine');
    for (const p of [0, .12, .27, .42, .56, .7, .86, 0]) {
      assert.ok(probe.render({...pose, weapon: id, matrix, reloadProgress: p}), `${id} ${p}`);
      const forearm = calls.scene.getObjectByName('BreacherSupportForearm');
      assert.ok(forearm.visible);
      assert.ok(up.clone().applyQuaternion(forearm.quaternion).dot(forearm.position.clone().sub(elbow.position).normalize()) > .999, `${id} ${p}: straight forearm`);
      assert.equal(gun.visible, true);
      for (const other of [vector, halberd]) if (other !== gun) assert.equal(other.visible, false);
      if (p >= .22 && p <= .8 && magazine.visible) {
        const centre = magazine.getWorldPosition(new THREE.Vector3()).add(tmp.set(0, -.05, 0));
        assert.ok(wrist.getWorldPosition(new THREE.Vector3()).distanceTo(centre) < .12, `${id} ${p}: hand on magazine`);
      }
    }
    assert.ok(Math.abs(wrist.position.y + .08) < .03, `${id}: back on the fore-end`);
  }
});

test('Longshot: a malformed asset only disables the Longshot and the Breacher keeps working', async t => {
  const {opts} = await setup(t);
  const longshot = await loadScene('szd-longshot-dmr.glb');
  longshot.getObjectByName('Sight').removeFromParent();
  const shotgun = await loadScene('szd-breacher.glb');
  const warn = console.warn; const warned = [];
  console.warn = (...a) => warned.push(a.join(' '));
  t.after(() => { console.warn = warn; });
  const probe = createViewmodelProbe({...opts, shotgun, scoped: {dmr: longshot}});
  t.after(() => probe.dispose());
  assert.equal(probe.hasLongshot, false);
  assert.equal(probe.hasBreacher, true);
  assert.ok(warned.some(m => m.includes('Longshot unavailable')));
  assert.equal(probe.render({...pose, weapon: 'dmr'}), false);
  const wrongWeapon = await loadScene('szd-longshot-dmr.glb');
  wrongWeapon.userData.weapon = 'smg';
  const probe2 = createViewmodelProbe({...opts, scoped: {dmr: wrongWeapon}});
  t.after(() => probe2.dispose());
  assert.equal(probe2.hasLongshot, false);
});

test('production packaging ships only the Kestrel: the scoped rifles are inside the preview-only block', () => {
  const script = readFileSync(new URL('../../deploy.sh', import.meta.url), 'utf8');
  const preview = script.slice(script.indexOf('if [ "${VERCEL_ENV:-}" = preview ]'), script.indexOf('fi\n', script.indexOf('if [ "${VERCEL_ENV:-}" = preview ]')));
  for (const file of ['szd-longshot-dmr.glb', 'szd-vector-marksman.glb', 'szd-halberd-50.glb']) {
    assert.ok(preview.includes(file), `${file} is in the preview block`);
    assert.equal(script.split(file).length - 1, 1, `${file} appears once`);
  }
});

test('the live game loads the full roster; previews and localhost opt in; legacy opts out', () => {
  const source = readFileSync(new URL('../../src/e1_viewmodel.js', import.meta.url), 'utf8');
  const gate = source.slice(source.indexOf('const testWeapons'), source.indexOf('if (testWeapons)'));
  assert.match(gate, /live \|\| \(\(preview \|\| local\) && preference === 'three'\)/);
  assert.match(gate, /preference === 'legacy' \|\| !\(live \|\| testWeapons\)/);
  for (const file of ['szd-longshot-dmr.glb', 'szd-vector-marksman.glb', 'szd-halberd-50.glb']) {
    assert.ok(source.indexOf(file) > source.indexOf('if (testWeapons)'), `${file} is only requested inside the testWeapons branch`);
  }
});

test('VK-12 without its grip hides the foregrip and holds the handguard; with the grip nothing changes', async t => {
  const {opts} = await setup(t);
  const probe = createViewmodelProbe(opts);
  t.after(() => probe.dispose());
  const foregrip = opts.asset.getObjectByName('Foregrip');
  const wrist = opts.asset.getObjectByName('wrist_L');
  probe.render({...pose, weapon: 'ar'});
  const gripPosition = wrist.position.clone(), gripTurn = wrist.quaternion.clone();
  assert.equal(foregrip.visible, true);
  probe.render({...pose, weapon: 'ar', foregrip: true});
  assert.equal(foregrip.visible, true);
  assert.ok(wrist.position.distanceTo(gripPosition) < 1e-6, 'position ' + wrist.position.distanceTo(gripPosition));
  assert.ok(wrist.quaternion.angleTo(gripTurn) < 1e-3, 'turn ' + wrist.quaternion.angleTo(gripTurn));
  probe.render({...pose, weapon: 'ar', foregrip: false});
  assert.equal(foregrip.visible, false);
  assert.ok(wrist.position.y > gripPosition.y + .06, 'the hand rises to the handguard underside');
  assert.ok(wrist.position.y < .04, 'and stays below the handguard (y .04)');
  assert.ok(wrist.quaternion.angleTo(gripTurn) > .5, 'turned flat under the handguard');
  const idle = wrist.position.clone();
  probe.render({...pose, weapon: 'ar', foregrip: false, reloadProgress: .3});
  const reaching = wrist.position.clone();
  probe.render({...pose, weapon: 'ar', foregrip: true, reloadProgress: .3});
  assert.ok(reaching.distanceTo(idle) > .1, 'the hand leaves the handguard for the magazine');
  probe.render({...pose, weapon: 'ar', foregrip: false, reloadProgress: 0});
  assert.ok(wrist.position.distanceTo(idle) < 1e-6, 'and comes back to it');
  probe.render({...pose, weapon: 'ar', foregrip: true});
  assert.equal(foregrip.visible, true, 'switching back to the grip shows it again');
});
