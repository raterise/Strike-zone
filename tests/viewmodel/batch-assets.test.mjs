import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {Box3, Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {animateRosterWeapon, prepareRosterWeapon} from '../../prototype/roster-viewmodels.mjs';

test('Warden seats its speedloader against the open cylinder and withdraws it empty', async () => {
  const bytes = readFileSync(new URL('../../prototype/assets/szd-warden-44.glb', import.meta.url));
  const {scene} = await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), ''
  );
  const gun = prepareRosterWeapon(THREE, scene, 'rev');
  const poseAt = reloadProgress => animateRosterWeapon(THREE, gun, {reloadProgress});
  const at = node => node.getWorldPosition(new Vector3());
  const closed = at(gun.cylinderSeat);
  assert.equal(gun.cylinderSeat.parent, gun.pivot);
  poseAt(0);
  assert.equal(gun.prop.visible, false);
  poseAt(.42);
  assert.equal(gun.prop.visible, true);
  assert.equal(gun.loaderRounds.visible, true);
  assert.ok(at(gun.prop).z > at(gun.cylinderSeat).z + .1);
  assert.equal(poseAt(.60), 1);
  const seat = at(gun.cylinderSeat);
  assert.ok(seat.x < closed.x - .04);
  assert.ok(seat.distanceTo(at(gun.prop)) < 1e-6);
  assert.ok(gun.prop.quaternion.angleTo(gun.pivot.quaternion) < 1e-6);
  poseAt(.70);
  assert.equal(gun.prop.visible, true);
  assert.equal(gun.loaderRounds.visible, false);
  assert.ok(at(gun.prop).z > seat.z);
  poseAt(1);
  assert.equal(gun.prop.visible, false);
  assert.ok(at(gun.cylinderSeat).distanceTo(closed) < 1e-6);
});

const batch = [
  ['ar2', 'rake-7', [0, .035, -1.03]],
  ['ar3', 'talon-4', [0, .035, -.91]],
  ['ar4', 'vandal', [0, .020, -.91]],
  ['smg2', 'wasp-9', [0, .027, -.44]],   // barrel centred on the flat nose
  ['smg3', 'mauler-45', [0, .010, -.66]],
  ['smg4', 'stinger', [0, 0, -.46]]
];

for (const [id, slug, muzzle] of batch) {
  test(`${slug} is an indexed viewmodel with sight, arm and reload anchors`, async () => {
    const bytes = readFileSync(new URL(`../../prototype/assets/szd-${slug}.glb`, import.meta.url));
    const {scene} = await new GLTFLoader().parseAsync(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), ''
    );
    assert.equal(scene.userData.weapon, id);
    const anchor = name => {
      const node = scene.getObjectByName(name);
      assert.ok(node, `missing ${name}`);
      return node;
    };
    const rear = anchor('Sight').position;
    const front = anchor('SightFront').position;
    assert.deepEqual(anchor('Muzzle').position.toArray(), muzzle);
    assert.ok(front.z < rear.z && front.z > muzzle[2]);
    assert.equal(front.x, rear.x);
    assert.equal(front.y, rear.y);

    const bounds = new Box3().setFromObject(scene);
    for (const side of ['L', 'R']) {
      const grip = anchor(`Grip_${side}`).position;
      const elbow = anchor(`Elbow_${side}`).position;
      assert.ok(bounds.distanceToPoint(grip) < .01);
      assert.ok(elbow.z > grip.z && elbow.y < grip.y);
    }
    const reloadRig = id === 'smg4' ? anchor('TopCassetteRig') : anchor('MagazineRig');
    assert.ok(reloadRig.getObjectByName('ReloadGrip'));
    const reload = anchor('ReloadGrip').getWorldPosition(new Vector3());
    assert.ok(new Box3().setFromObject(reloadRig).distanceToPoint(reload) < .01);

    let triangles = 0;
    scene.traverse(object => {
      if (!object.isMesh) return;
      const {index, attributes} = object.geometry;
      assert.ok(index && index.count % 3 === 0);
      assert.ok(index.array.every(vertex => vertex < attributes.position.count));
      triangles += index.count / 3;
    });
    assert.ok(triangles > 1000 && triangles < 2600, `triangles ${triangles}`);
    assert.ok(bytes.length < 125 * 1024, `bytes ${bytes.length}`);
  });
}

for (const [id, slug] of [['sg2', 'riot-12'], ['sg3', 'scatter']]) {
  test(`${slug} keeps the reload object separate from the receiver`, async () => {
    const bytes = readFileSync(new URL(`../../prototype/assets/szd-${slug}.glb`, import.meta.url));
    const {scene} = await new GLTFLoader().parseAsync(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), ''
    );
    assert.equal(scene.userData.weapon, id);
    for (const name of ['Sight', 'SightFront', 'Muzzle', 'Grip_L', 'Grip_R', 'Elbow_L', 'Elbow_R', 'ReloadGrip']) {
      assert.ok(scene.getObjectByName(name), name);
    }
    const muzzle = scene.getObjectByName('Muzzle');
    const originalMuzzle = muzzle.getWorldPosition(new Vector3());
    assert.equal(originalMuzzle.z, -.82);
    if (id === 'sg2') {
      const mag = scene.getObjectByName('MagazineRig');
      assert.ok(mag.getObjectByName('MagazineBody') && mag.getObjectByName('ReloadGrip'));
      mag.position.y -= .2;
      assert.equal(originalMuzzle.distanceTo(muzzle.getWorldPosition(new Vector3())), 0);
    } else {
      const hinge = scene.getObjectByName('BreakActionRig');
      const grip = hinge.getObjectByName('Grip_L');
      const wristTarget = grip.getWorldPosition(new Vector3());
      assert.ok(hinge.getObjectByName('Breech_L') && hinge.getObjectByName('Breech_R'));
      assert.ok(scene.getObjectByName('ShellRig').getObjectByName('ReloadGrip'));
      hinge.rotation.x = -.42;
      assert.ok(muzzle.getWorldPosition(new Vector3()).y < originalMuzzle.y - .2);
      assert.ok(grip.getWorldPosition(new Vector3()).distanceTo(wristTarget) > .06);
    }
  });
}
