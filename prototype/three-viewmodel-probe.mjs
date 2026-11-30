/* The preview build serves this module alongside the pinned Three.js modules. */
export function createViewmodelProbe({THREE, worldCanvas, rifle}) {
  const canvas = document.createElement('canvas');
  canvas.id = 'sz-three-viewmodel';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'fixed', inset: '0', width: '100%', height: '100%',
    pointerEvents: 'none', zIndex: '1', display: 'none'
  });

  let renderer, scene, camera, model, geometry, magazine, supportHand, flash, foregrip;
  let lost = false, disposed = false, visible = false;
  let width, height, pixelRatio;
  const materials = new Map();

  function show(next) {
    if (next === visible) return;
    visible = next;
    canvas.style.display = next ? 'block' : 'none';
  }

  function onLost(event) {
    event.preventDefault();
    lost = true;
    show(false);
  }

  function onRestored() {
    lost = false;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    show(false);
    canvas.remove();
    canvas.removeEventListener('webglcontextlost', onLost);
    canvas.removeEventListener('webglcontextrestored', onRestored);
    geometry?.dispose();
    for (const material of materials.values()) material.dispose();
    renderer?.dispose();
  }

  try {
    renderer = new THREE.WebGLRenderer({
      canvas, alpha: true, antialias: false, powerPreference: 'low-power'
    });
    renderer.setClearColor(0, 0);
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(60, 1, 0.02, 10);
    model = new THREE.Group();
    model.matrixAutoUpdate = false;
    scene.add(model);
    geometry = new THREE.BoxGeometry(1, 1, 1);
    scene.add(new THREE.HemisphereLight(0xffeed9, 0x647383, 2));
    const light = new THREE.DirectionalLight(0xffeed9, 2.2);
    light.position.set(-1, 2, 1);
    scene.add(light);

    function box(color, x, y, z, w, h, d, emissive = false) {
      if (!materials.has(color)) {
        materials.set(color, emissive ? new THREE.MeshBasicMaterial({color}) :
          new THREE.MeshLambertMaterial({color}));
      }
      const mesh = new THREE.Mesh(geometry, materials.get(color));
      mesh.position.set(x, y, z);
      mesh.scale.set(w, h, d);
      model.add(mesh);
      return mesh;
    }

    const shell = 0x567682, dark = 0x253541, cuff = 0x4c493d, glove = 0x302d26;
    const [mx, my, mz] = rifle.muzzle;
    const [railY] = rifle.rail;
    box(shell, 0, 0.046, 0.015, 0.084, 0.091, 0.37);
    box(shell, 0, 0.044, -0.35, 0.081, 0.083, 0.37);
    const barrelLength = -0.5 - mz;
    box(dark, mx, my, mz + barrelLength / 2, 0.032, 0.032, barrelLength);
    box(dark, mx, my, mz + 0.022, 0.048, 0.048, 0.044);
    box(dark, 0, 0.025, 0.29, 0.073, 0.082, 0.23);
    box(dark, 0, -0.055, 0.105, 0.046, 0.14, 0.048).rotation.x = -0.24;
    magazine = box(dark, 0, -0.107, -0.055, 0.049, 0.14, 0.074);
    magazine.rotation.x = 0.19;

    const sightHeight = rifle.sightY - railY;
    box(0x79d3a9, 0, railY + sightHeight / 2, rifle.railF, 0.006, sightHeight, 0.009);
    for (const side of [-1, 1]) {
      box(dark, side * 0.017, railY + sightHeight / 2, rifle.ironZ, 0.006, sightHeight, 0.025);
    }
    box(glove, 0.013, -0.097, 0.132, 0.073, 0.074, 0.072);
    box(cuff, 0.053, -0.147, 0.26, 0.09, 0.09, 0.23).rotation.y = 0.33;
    foregrip = box(dark, 0, -0.055, -0.31, 0.036, 0.102, 0.046);
    supportHand = box(glove, -0.019, -0.018, -0.31, 0.087, 0.07, 0.105);
    flash = box(0xffc058, mx, my, mz - 0.036, 0.044, 0.044, 0.073, true);
    flash.rotation.z = Math.PI / 4;

    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
    worldCanvas.insertAdjacentElement('afterend', canvas);
  } catch (error) {
    dispose();
    throw error;
  }

  function render(pose) {
    if (disposed || lost) return false;

    const w = Math.max(1, worldCanvas.clientWidth);
    const h = Math.max(1, worldCanvas.clientHeight);
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    if (w !== width || h !== height || ratio !== pixelRatio) {
      width = w;
      height = h;
      pixelRatio = ratio;
      // Use physical dimensions here so a resize updates the drawing buffer once.
      renderer.setSize(Math.floor(w * ratio), Math.floor(h * ratio), false);
    }
    if (pose.aspect !== camera.aspect) {
      camera.aspect = pose.aspect;
      camera.updateProjectionMatrix();
    }

    model.matrix.fromArray(pose.matrix);
    model.matrixWorldNeedsUpdate = true;
    magazine.scale.y = pose.extendedMagazine ? 0.2 : 0.14;
    magazine.position.y = (pose.extendedMagazine ? -0.137 : -0.107) + pose.magazineOffset * 0.9;
    magazine.position.z = -0.055 + pose.magazineOffset * 0.05;
    magazine.rotation.x = 0.19 - pose.magazineOffset * 0.15;
    foregrip.visible = pose.grip;
    magazine.visible = pose.hasMagazine;
    supportHand.position.y = (pose.grip ? -0.064 : -0.018) - pose.handOffset * 0.22;
    supportHand.position.z = -0.31 + pose.handOffset * 0.2;
    flash.visible = pose.flash;
    renderer.render(scene, camera);
    if (lost || renderer.getContext().isContextLost()) {
      show(false);
      return false;
    }
    show(true);
    return true;
  }

  return {render, hide: () => show(false), dispose};
}
