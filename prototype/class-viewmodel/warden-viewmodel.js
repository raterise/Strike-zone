import {createSightAlignment} from './sight-alignment.js';

export function createWardenViewmodel(THREE, {scene, source, motion, arms, geometries, materials}) {
  const view = new THREE.Group();
  view.name = 'Warden viewmodel';
  view.visible = false;
  scene.add(view);
  view.add(source.scene);
  const parts = motion.groups.map(name => source.scene.getObjectByName(name));
  if (parts.some(part => !part) || !arms) throw new Error('Incomplete authored Warden rig');
  const frame = source.scene.getObjectByName('Weapon');
  const sight = (x,y,z) => {
    const point = new THREE.Object3D();
    point.position.set(x,y,z);
    frame.add(point);
    return point;
  };
  // Centers of the rear notch opening and the top of the front blade in the rested mesh.
  const rear = sight(.04836, -.0291, -.5079);
  const front = sight(.03553, -.00535, -.82149);
  const muzzle = sight(.033, -.042, -.839);
  const flash = new THREE.Mesh(
    new THREE.SphereGeometry(.028,8,5),
    new THREE.MeshBasicMaterial({color:0xffca79, transparent:true, opacity:.82})
  );
  flash.position.z = -.025;
  flash.scale.set(.65,.65,1.7);
  muzzle.add(flash);
  // The finish read a little bright beside the M4 and P90: the frame, slide and magazine are toned down (base colour
  // times WARDEN_SHADE, about 10% darker on screen); the brass round keeps its colour.
  const WARDEN_SHADE = .78;
  const shaded = new Set();
  source.scene.traverse(object => {
    if (object.geometry) geometries.add(object.geometry);
    if (object.material) for (const material of [].concat(object.material)) {
      materials.add(material);
      if (/^Warden (MainBody|Slide|Magazine)/.test(material.name) && !shaded.has(material)) { shaded.add(material); material.color.multiplyScalar(WARDEN_SHADE); }
    }
  });

  const q = new THREE.Quaternion();
  const slide = source.scene.getObjectByName('Charging_Handle');
  const chamberRound = source.scene.getObjectByName('Mag_Bullet');
  const alignSights = createSightAlignment(THREE);
  let shownAt = null;
  function setVisible(visible) {
    if (!visible) shownAt = null;
    view.visible = visible;
  }
  function renderPose(pose, camera) {
    shownAt ??= pose.now;
    if (pose.reloadProgress > 0) shownAt = Math.min(shownAt,pose.now-680);

    const equipAge = (pose.now-shownAt)/1000;
    const firing = pose.shotAge >= 0 && pose.shotAge < .31;
    let name = 'Idle', progress = 0;
    if (pose.reloadProgress > 0) {
      name = pose.loaded ? 'Reload' : 'Reload_Empty';
      progress = pose.reloadProgress;
    } else if (firing) {
      name = 'Fire';
      progress = pose.shotAge/.31;
      shownAt = Math.min(shownAt,pose.now-680);
    } else if (equipAge < .68) {
      name = 'Equip';
      progress = Math.max(0,equipAge/.68);
    } else {
      progress = (equipAge*.45)%1;
    }

    const frames = motion.clips[name];
    const f = THREE.MathUtils.clamp(progress,0,1)*(frames.length-1);
    const i = Math.floor(f);
    const [gunA,handsA] = frames[i];
    const [gunB,handsB] = frames[Math.min(i+1,frames.length-1)];
    const mix = f-i;
    parts.forEach((part,index) => {
      const a = gunA[index], b = gunB[index];
      part.position.set(
        THREE.MathUtils.lerp(a[0],b[0],mix),
        THREE.MathUtils.lerp(a[1],b[1],mix),
        THREE.MathUtils.lerp(a[2],b[2],mix)
      );
      part.quaternion.fromArray(a,3).slerp(q.fromArray(b,3),mix);
    });
    const emptyAtRest = !pose.loaded && pose.reloadProgress === 0 && !firing;
    if (emptyAtRest) slide.position.z += .036;
    chamberRound.visible = !emptyAtRest;
    const {bobX,bobY,sprint} = pose.motion;
    const aim = pose.ads;
    view.position.set(.105*(1-aim)+bobX+sprint*.055,-.08*(1-aim)-bobY-sprint*.075,.075*(1-aim));
    view.rotation.set(-sprint*.19,-sprint*.23,-sprint*.10);
    view.updateMatrixWorld(true);
    alignSights(view,rear,front,aim,pose.reloadProgress);
    arms.poseClip(view,handsA,handsB,mix);
    flash.visible = pose.flash;
    if (pose.debug) {
      return {weapon:'rev',action:name,progress,muzzle:muzzle.getWorldPosition(new THREE.Vector3()).toArray(),
        elbows:arms.elbows(camera),support:arms.contact(camera)};
    }
  }
  return {setVisible,renderPose,muzzle};
}
