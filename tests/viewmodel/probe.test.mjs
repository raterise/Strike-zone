import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createViewmodelProbe} from '../../prototype/three-viewmodel-probe.mjs';

function setup(t) {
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
    clientWidth: 1280, clientHeight: 720,
    insertAdjacentElement(where, element) {
      assert.equal(where, 'afterend');
      assert.equal(element, canvas);
    }
  };
  const oldDoc = globalThis.document, oldWin = globalThis.window;
  t.after(() => { globalThis.document = oldDoc; globalThis.window = oldWin; });
  globalThis.document = {createElement: () => canvas};
  globalThis.window = {devicePixelRatio: 2};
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
  const rifle = {muzzle: [0, 0.035, -0.91], rail: [0.098, -0.2], sightY: 0.132, ironZ: 0, railF: -0.5};
  return {opts: {THREE: {...THREE, WebGLRenderer}, worldCanvas, rifle}, canvas, calls, events};
}

const pose = {
  matrix: new THREE.Matrix4().makeTranslation(0.2, -0.2, -0.62).elements,
  aspect: 16 / 9, magazineOffset: 0, hasMagazine: true, handOffset: 0, flash: false
};

test('renders the supplied pose and resizes only when dimensions or DPR change', t => {
  const {opts, canvas, calls} = setup(t);
  const probe = createViewmodelProbe(opts);
  t.after(() => probe.dispose());
  assert.equal(canvas.style.display, 'none');
  assert.equal(probe.render(pose), true);
  assert.equal(canvas.style.display, 'block');
  assert.deepEqual(calls.scene.children.find(child => child.isGroup).matrix.elements, pose.matrix);
  assert.equal(probe.render(pose), true);
  assert.deepEqual(calls.sizes, [[1920, 1080]]);
  opts.worldCanvas.clientWidth = 720;
  window.devicePixelRatio = 1;
  probe.render({...pose, aspect: 1});
  assert.deepEqual(calls.sizes, [[1920, 1080], [720, 720]]);
  assert.equal(calls.aspect, 1);
});

test('hides on context loss, resumes after a successful frame, and disposes once', t => {
  const {opts, canvas, calls, events} = setup(t);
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

test('renderer initialization failure removes the canvas', t => {
  const {opts, calls} = setup(t);
  opts.THREE.WebGLRenderer = class {
    constructor() { throw new Error('WebGL unavailable'); }
  };
  assert.throws(() => createViewmodelProbe(opts), /WebGL unavailable/);
  assert.equal(calls.removed, 1);
});
