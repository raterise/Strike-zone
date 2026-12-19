import * as THREE from '../three.module.min.js';
import {GLTFLoader} from '../loaders/GLTFLoader.js';
import {createRosterArms} from './roster-arms-0fc015967c71.js';
import {createWardenViewmodel} from './warden-viewmodel-a361ec8297af.js';

export async function loadBenchmarkWarden(worldCanvas) {
  const loader = new GLTFLoader();
  const load = name => loader.loadAsync(new URL(name, import.meta.url).href);
  const [source, authored, motion] = await Promise.all([
    load('./warden-authored-4c3ceb1683ef.glb'), load('./M4_Viewmodel.glb'),
    fetch(new URL('./warden-motion-d86542f170cd.json', import.meta.url)).then(response => {
      if (!response.ok) throw new Error('Could not load the Warden animation');
      return response.json();
    })
  ]);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, 1, .02, 10);
  const arms = createRosterArms(THREE, {scene, authored});
  const warden = createWardenViewmodel(THREE, {scene, source, motion, arms,
    geometries: new Set(), materials: new Set()});
  scene.add(new THREE.HemisphereLight(0xffeed9, 0x647383, 2));
  const light = new THREE.DirectionalLight(0xffeed9, 2.2);
  light.position.set(-1, 2, 1);
  scene.add(light);

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {position:'absolute', inset:'0', width:'100%', height:'100%',
    pointerEvents:'none', zIndex:'1', display:'none'});
  const renderer = new THREE.WebGLRenderer({
    canvas, alpha:true, antialias:false, powerPreference:'low-power'
  });
  renderer.setClearColor(0, 0);
  worldCanvas.insertAdjacentElement('afterend', canvas);
  let width = 0, height = 0;
  return {
    hide() {
      warden.setVisible(false);
      canvas.style.display = 'none';
    },
    render(pose) {
      if (renderer.getContext().isContextLost()) return null;
      if (width !== worldCanvas.width || height !== worldCanvas.height) {
        width = worldCanvas.width;
        height = worldCanvas.height;
        renderer.setSize(width, height, false);
      }
      if (camera.aspect !== pose.aspect) {
        camera.aspect = pose.aspect;
        camera.updateProjectionMatrix();
      }
      warden.setVisible(true);
      canvas.style.display = 'block';
      const action = warden.renderPose(pose, camera);
      renderer.render(scene, camera);
      return {action, triangles:renderer.info.render.triangles};
    }
  };
}
