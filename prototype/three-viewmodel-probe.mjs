/* Strike Zone Delta — opt-in Three.js overlay probe.
 * This module is deliberately NOT loaded by index.html yet.
 * Integration must bundle/pin three locally and wire the lifecycle to the game loop.
 * No gameplay, network, or existing WebGL state is modified here.
 */
export function createViewmodelProbe({THREE, worldCanvas, enabled = false}) {
  if (!enabled || !THREE || !worldCanvas) return null;
  let renderer, canvas, scene, camera, cube, lost = false;
  try {
    canvas = document.createElement('canvas');
    canvas.id = 'sz-three-viewmodel';
    Object.assign(canvas.style, {
      position:'fixed', inset:'0', width:'100%', height:'100%',
      pointerEvents:'none', zIndex:'1', display:'block'
    });
    worldCanvas.insertAdjacentElement('afterend', canvas);
    renderer = new THREE.WebGLRenderer({
      canvas, alpha:true, antialias:false, powerPreference:'low-power'
    });
    renderer.setClearColor(0x000000, 0);
    renderer.autoClear = true;
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(65, 1, 0.01, 10);
    camera.position.z = 1.8;
    cube = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.16, 0.55),
      new THREE.MeshBasicMaterial({color:0xffaa22})
    );
    cube.position.set(0.28,-0.25,0);
    scene.add(cube);
  } catch (error) {
    try { renderer?.dispose(); } catch (_) {}
    canvas?.remove();
    return null;
  }
  const onLost = e => { e.preventDefault(); lost = true; canvas.style.display = 'none'; };
  const onRestored = () => { lost = false; canvas.style.display = 'block'; };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);
  let disposed = false;
  function resize() {
    if (disposed) return;
    const w = Math.max(1,worldCanvas.clientWidth), h = Math.max(1,worldCanvas.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w,h,false);
    camera.aspect = w/h;
    camera.updateProjectionMatrix();
  }
  function render(seconds = 0) {
    if (disposed || lost) return false;
    resize();
    cube.rotation.y = Math.sin(seconds)*0.15;
    renderer.render(scene,camera);
    return true;
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    canvas.removeEventListener('webglcontextlost',onLost);
    canvas.removeEventListener('webglcontextrestored',onRestored);
    cube.geometry.dispose();
    cube.material.dispose();
    renderer.dispose();
    canvas.remove();
  }
  return {render,resize,dispose,get lost(){return lost;}};
}
