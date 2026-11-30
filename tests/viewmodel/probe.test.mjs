import test from 'node:test';
import assert from 'node:assert/strict';
import {createViewmodelProbe} from '../../prototype/three-viewmodel-probe.mjs';

function setup() {
  const events = new Map(), calls = {renders:0,disposed:0,removed:0,sizes:[]};
  const canvas = {
    style:{}, addEventListener:(n,fn)=>events.set(n,fn),
    removeEventListener:n=>events.delete(n),
    remove:()=>calls.removed++
  };
  const worldCanvas = {clientWidth:1280,clientHeight:720,
    insertAdjacentElement:(where,el)=>{assert.equal(where,'afterend');assert.equal(el,canvas)}};
  const oldDoc=globalThis.document,oldWin=globalThis.window;
  globalThis.document={createElement:()=>canvas};
  globalThis.window={devicePixelRatio:2};
  class WebGLRenderer {
    setClearColor() {}
    setPixelRatio(v){calls.pixelRatio=v}
    setSize(w,h){calls.sizes.push([w,h])}
    render(){calls.renders++}
    dispose(){calls.disposed++}
  }
  class PerspectiveCamera {position={z:0};updateProjectionMatrix(){}}
  class Mesh {position={set(){}};rotation={};geometry={dispose(){}};material={dispose(){}}}
  const THREE={WebGLRenderer,Scene:class{add(){}},PerspectiveCamera,Mesh,
    BoxGeometry:class{},MeshBasicMaterial:class{}};
  return {THREE,worldCanvas,canvas,calls,events,restore(){globalThis.document=oldDoc;globalThis.window=oldWin}};
}
test('off by default creates no canvas',()=>assert.equal(createViewmodelProbe({enabled:false}),null));
test('probe renders, limits DPR, handles context loss, and disposes',()=>{
  const e=setup();
  try {
    const probe=createViewmodelProbe({THREE:e.THREE,worldCanvas:e.worldCanvas,enabled:true});
    assert.ok(probe);
    assert.equal(probe.render(1),true);
    assert.equal(e.calls.renders,1);
    assert.deepEqual(e.calls.sizes[0],[1280,720]);
    assert.equal(e.calls.pixelRatio,1.5);
    let prevented=false;
    e.events.get('webglcontextlost')({preventDefault(){prevented=true}});
    assert.equal(prevented,true);
    assert.equal(probe.render(2),false);
    e.events.get('webglcontextrestored')();
    assert.equal(probe.render(3),true);
    probe.dispose();
    probe.dispose();
    assert.equal(probe.render(4),false);
    assert.equal(e.calls.disposed,1);
    assert.equal(e.calls.removed,1);
  } finally {e.restore()}
});
