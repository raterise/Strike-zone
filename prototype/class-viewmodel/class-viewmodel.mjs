import {createSightAlignment} from './sight-alignment.js';
import {createMuzzleBlast} from './muzzle-blast.js';
import {createWardenViewmodel} from './warden-viewmodel.js';
import {createKnifeViewmodel} from './knife-viewmodel.js';
/* The preview build serves this module alongside the pinned Three.js modules. */
import {createAuthoredBreacher} from './breacher-authored.js';
import {createRosterArms} from './roster-arms.js';
import {createSceneLight} from './scene-light.js';
import {createHandLife} from './hand-life.js';
import {ROSTER_VIEWMODELS, animateRosterWeapon, prepareRosterWeapon, sampleP90Clip} from './roster-viewmodels.js';
export {ROSTER_VIEWMODELS};
/* The optional gun-space assets share the overlay, canvas and lights with the rifle.
   Each is validated on its own: a missing or malformed asset only turns that weapon's Three.js path off. */
function prepareGun(THREE, root, weapon, rootName) {
  const nodes = {};
  const loaderNodes = weapon === 'sg' ? ['LoadPort', 'ShellRig'] : ['MagazineRig', 'Magazine'];
  for (const name of [rootName, 'Sight', 'SightFront', 'Muzzle', ...loaderNodes]) {
    nodes[name] = root.getObjectByName(name);
    if (!nodes[name]) throw new Error(`${weapon} viewmodel is missing ${name}`);
  }
  if (root.userData.weapon !== weapon) throw new Error(`Viewmodel asset is not authored for weapon ${weapon}`);
  const flash = Array.isArray(root.userData.flash) && root.userData.flash.length === 3
    ? root.userData.flash : [0.034, 0.034, 0.056];
  // Fraction of the flash length that sits beyond the muzzle (the default puts it entirely in front).
  const flashLead = typeof root.userData.flashLead === 'number' ? root.userData.flashLead : 0.5;
  // A short barrel can end behind the support fist; such a flash draws over the hands, as the legacy glow does.
  const flashOverHands = root.userData.flashOverHands === true;
  // Optional [standard, extended] magazine lengths: the extended magazine stretches the body and moves the base plate.
  const lengths = Array.isArray(root.userData.magazine) && root.userData.magazine.length === 2
    ? root.userData.magazine : null;
  return {
    weapon, root, rig: nodes.MagazineRig, magazine: nodes.Magazine, flashSize: flash, flashLead, flashOverHands, lengths,
    // Optional attachment meshes ('slot:id' -> node name), shown only while that attachment is equipped.
    attachmentNodes: Object.entries(root.userData.attachmentNodes || {})
      .flatMap(([key, names]) => [].concat(names).map(name => [key, root.getObjectByName(name)])).filter(([, node]) => node),
    // Parts an attachment replaces ('slot:id' -> node names hidden while it is equipped, e.g. irons hide the scope).
    attachmentHides: Object.entries(root.userData.attachmentHides || {})
      .map(([key, names]) => [key, names.map(name => root.getObjectByName(name)).filter(Boolean)]),
    // Sight markers an attachment brings ('slot:id' -> [rear, front] node names) and their height for the ADS blend.
    attachmentSights: Object.entries(root.userData.attachmentSights || {})
      .map(([key, [rear, front]]) => [key, root.getObjectByName(rear), root.getObjectByName(front)])
      .filter(([, rear, front]) => rear && front)
      .map(([key, rear, front]) => [key, [rear, front], rear.getWorldPosition(new THREE.Vector3()).y]),
    magazineBody: nodes.Magazine?.getObjectByName('MagazineBody'),
    magazinePlate: nodes.Magazine?.getObjectByName('MagazinePlate'),
    magazineRest: nodes.Magazine?.position.clone(),
    shell: nodes.ShellRig,
    port: nodes.LoadPort?.getWorldPosition(new THREE.Vector3()),
    sightY: nodes.Sight.getWorldPosition(new THREE.Vector3()).y,
    muzzle: nodes.Muzzle.getWorldPosition(new THREE.Vector3())
  };
}

// Speed (no change to the picture): opaque surfaces draw one-sided (every gun and arm mesh is closed, so the back faces
// were only ever hidden behind front faces; checked pixel for pixel on every overlay weapon at hip, aiming and mid-reload, and it
// halves the overlay's shading), and the world's Ultra grade is done at the end of each material's shader instead of as a
// CSS filter on the whole overlay canvas (that made the browser filter a full-screen layer every frame). Same numbers as
// the filter it replaces (scene-light.js grade(): brightness .93, saturate .84, contrast 1.07), in the same order.
const GRADE_GLSL = `
  if (szGrade > .5) {
    vec3 szC = clamp(gl_FragColor.rgb * .93, 0., 1.);
    szC = clamp(mix(vec3(dot(szC, vec3(.213, .715, .072))), szC, .84), 0., 1.);
    gl_FragColor.rgb = clamp((szC - .5) * 1.07 + .5, 0., 1.);
  }`;
// open edges that can face the camera: the sleeve's cut end in the P90 reload, the Warden's slide underside when it locks back
const KEEP_TWO_SIDED = new Set(['VeteranArms', 'Warden Slide']);
// How worn the guns look (0 clean, 1 full dust and grime), and materials left clean (brass, sleeves, flash).
const GUN_WEAR = .7, WEAR_SKIP = /Bullet|brass|Flash|flash|Sleeve|Glove|Hand/;

// Wear on the guns (not the arms): the guns read factory-clean beside the Ultra maps' weathered steel. Dust settles
// on the upward faces in patches, and grime breaks up the finish everywhere, in object space so it stays put on the
// gun; dusty spots go matt and lose their metal sheen. Pure shader math, no extra textures.
const WEAR_GLSL_HEAD = `
varying vec3 vSzP; uniform float szWear;
float szH(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float szN(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(szH(i), szH(i + vec3(1,0,0)), f.x), mix(szH(i + vec3(0,1,0)), szH(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(szH(i + vec3(0,0,1)), szH(i + vec3(1,0,1)), f.x), mix(szH(i + vec3(0,1,1)), szH(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;
const WEAR_GLSL = `
  {
    float szUp = smoothstep(.1, .8, normalize(vNormal).y);
    float szD = szN(vSzP * 60.) * .4 + szN(vSzP * 210.) * .6;
    float szDust = szWear * clamp(szUp * smoothstep(.42, .8, szD) + .25 * smoothstep(.62, .92, szN(vSzP * 31. + 7.)) * smoothstep(.45, .8, szD), 0., 1.);
    diffuseColor.rgb *= mix(1., .86 + .28 * szN(vSzP * 14. + 3.), szWear);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.06, .055, .047), szDust * .7);
    roughnessFactor = mix(roughnessFactor, 1., szDust * .9);
    metalnessFactor = mix(metalnessFactor, 0., szDust * .8);
  }`;
const wearOn = {value: GUN_WEAR};
function tuneMaterials(THREE, root, gradeOn, done) {
  root.traverse(o => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) {
      if (!m || done.has(m) || m.isShaderMaterial) continue;
      done.add(m);
      if (!m.transparent && m.side === THREE.DoubleSide && !KEEP_TWO_SIDED.has(m.name)) m.side = THREE.FrontSide;
      const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
      m.onBeforeCompile = function (sh, r) {
        prev.call(this, sh, r);
        sh.uniforms.szGrade = gradeOn;
        sh.fragmentShader = 'uniform float szGrade;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>' + GRADE_GLSL);
        if (wear) {
          sh.uniforms.szWear = wearOn;
          sh.vertexShader = 'varying vec3 vSzP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vSzP = transformed;');
          sh.fragmentShader = WEAR_GLSL_HEAD + sh.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>' + WEAR_GLSL);
        }
      };
      const wear = !o.isSkinnedMesh && m.isMeshStandardMaterial && !m.transparent && !WEAR_SKIP.test(m.name || '');
      m.customProgramCacheKey = function () { return (prevKey ? prevKey.call(this) : '') + '|szGrade' + (wear ? '|wear' : ''); };
      m.needsUpdate = true;
    }
  });
}

// MP5 (Hornet): nose-up at the hip in radians, and eye room behind the rear drum when aiming (tuned in game).
const MP5_HIP_PITCH = 4 * Math.PI / 180, MP5_ADS_ROOM = .2, MP5_HIP = [0, -.07, .02];

// Extra eye distance behind each optic's rear window when aiming, in rifle units (tuned in game).
const OPTIC_RELIEF = {'optic:reflex': -.25, 'optic:holo': -.16};

export function createViewmodelProbe({THREE, worldCanvas, asset, sidearm, smg, shotgun, scoped = {}, roster = {}, authoredHands, breacherReload, wardenAuthored, knifeAuthored}) {
  const magazine = asset.getObjectByName('Magazine');
  const supportWrist = asset.getObjectByName('wrist_L');
  const supportGrip = asset.getObjectByName('Grip_L');
  const sight = asset.getObjectByName('Sight');
  const muzzle = asset.getObjectByName('Muzzle');
  const rifle = asset.getObjectByName('Rifle');
  const gripWrist = asset.getObjectByName('wrist_R');
  const supportElbow = asset.getObjectByName('elbow_L');
  const gripElbow = asset.getObjectByName('elbow_R');
  const supportSleeve = asset.getObjectByName('Woven_sleeve_L');
  const supportCuff = asset.getObjectByName('Woven_sleeve_L_1');
  const supportHandRig = asset.getObjectByName('HandRig_L');
  if (!magazine || !supportWrist || !supportGrip || !sight || !muzzle || !rifle || !gripWrist || !supportElbow || !gripElbow) {
    throw new Error('Kestrel viewmodel is missing required nodes');
  }
  const magazineRest = magazine.position.clone();
  const magazineScale = magazine.scale.y;
  const wristRest = supportWrist.position.clone();
  const supportRotation = supportWrist.quaternion.clone();
  const gripRest = gripWrist.position.clone();
  const gripRotation = gripWrist.quaternion.clone();
  const rightGripOffset = gripRest.clone().sub(asset.getObjectByName('Grip_R').position);
  const hornetSupport = new THREE.Vector3(-.026, -.094, -.342);
  const hornetSupportTurn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 1.05)
    .multiply(supportRotation);
  const hornetMagazine = new THREE.Vector3(-.052, -.23, -.17);
  // VK-12 without its vertical grip: hide the foregrip (with its rail block) and hold the handguard underside (y .04)
  // with the same turned hand as the Hornet, about as far below its handguard.
  const kestrelForegrip = asset.getObjectByName('Foregrip');
  const kestrelHandguard = new THREE.Vector3(-.036, -.03, -.42);
  const kestrelHandguardTurn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), .94)
    .multiply(supportRotation);
  const kestrelSupport = new THREE.Vector3();
  const kestrelSupportTurn = new THREE.Quaternion();
  const magazineTarget = new THREE.Vector3();
  const forwardAxis = new THREE.Vector3(0, 0, 1);
  const upAxis = new THREE.Vector3(0, 1, 0);
  const breacherSupport = new THREE.Vector3(-.016, -.079, -.43);
  const breacherSupportTurn = new THREE.Quaternion().setFromAxisAngle(forwardAxis, 1.24).multiply(supportRotation);
  const breacherLoadTurn = new THREE.Quaternion().setFromAxisAngle(forwardAxis, .46).multiply(supportRotation);
  const breacherGripTurn = new THREE.Quaternion().setFromAxisAngle(forwardAxis, .24).multiply(gripRotation);
  const shellInHand = new THREE.Vector3(.071, -.002, .029);
  const shellTurn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
  const shellWorldOffset = shellInHand.clone().applyQuaternion(breacherLoadTurn);
  const supply = new THREE.Vector3(-.22, -.53, .30);
  const loadWrist = new THREE.Vector3();
  const armDirection = new THREE.Vector3();
  // The glove's cuff extends back from the wrist joint. Keep the forearm end inside it.
  const cuffOffset = new THREE.Vector3(-.023, -.024, -.021);
  const cuffCenter = new THREE.Vector3();
  const breacherReloadElbow = new THREE.Vector3(-.36, -.36, .25);
  const breacherShoulder = new THREE.Vector3(-.50, -.36, .37);
  const shoulderCenter = new THREE.Vector3();
  const kestrelHipElbow = new THREE.Vector3(-.35, -.192, -.105);
  const kestrelAimElbow = new THREE.Vector3(-.29, -.226, -.14);
  const kestrelReloadElbow = new THREE.Vector3(-.32, -.34, .04);
  const kestrelShoulder = new THREE.Vector3(-.25, -.37, .29);
  const cuffAim = new THREE.Quaternion();
  const cuffNeutral = new THREE.Quaternion();
  const cuffDirection = new THREE.Vector3();
  const armRigs = [
    {elbow: supportElbow, wrist: supportWrist, fit: new THREE.Vector3(-.34, -.128, .015)},
    {elbow: gripElbow, wrist: gripWrist, fit: new THREE.Vector3(.22, -.32, .50)}
  ].map(arm => ({
    ...arm,
    restPosition: arm.elbow.position.clone(),
    restRotation: arm.elbow.quaternion.clone(),
    restAxis: upAxis.clone().applyQuaternion(arm.elbow.quaternion)
  }));
  const magazineGrip = [];
  supportWrist.traverse(joint => {
    const pose = joint.userData.magazineGripPose;
    if (!pose) return;
    const position = new THREE.Vector3().fromArray(pose.position);
    const rotation = new THREE.Quaternion().fromArray(pose.rotation);
    // Settle the support thumb against the handguard before blending into reload.
    const curl = joint.name.startsWith('thumb_') ? 0.85 : 0;
    magazineGrip.push({
      joint,
      restPosition: joint.position.clone().lerp(position, curl),
      restRotation: joint.quaternion.clone().slerp(rotation, curl),
      position,
      rotation
    });
  });
  const moveToMagazine = magazineRest.clone().add(new THREE.Vector3(-0.036, -0.075, -0.015))
    .sub(supportGrip.getWorldPosition(new THREE.Vector3()));
  const magazineDrop = new THREE.Vector3(-0.025, -0.31, 0.05);
  const startRotation = magazine.rotation.x;
  const sightY = sight.getWorldPosition(new THREE.Vector3()).y;
  const muzzlePosition = muzzle.getWorldPosition(new THREE.Vector3());
  const optional = new Map();
  // Scoped rifles share the Breacher's straight-forearm arm rig; the scope hides them like the legacy gun.
  const SCOPED = new Set(['dmr', 'dmr2', 'snp2']);
  for (const [source, id, name, node = name] of [[sidearm, 'pis', 'Sidearm'], [smg, 'smg', 'Hornet'], [shotgun, 'sg', 'Breacher'],
    [scoped.dmr, 'dmr', 'Longshot'], [scoped.dmr2, 'dmr2', 'Vector Marksman', 'Vector'],
    [scoped.snp2, 'snp2', 'Halberd']]) {
    if (!source) continue;
    try {
      if ((id === 'sg' || SCOPED.has(id)) && (!supportSleeve?.isSkinnedMesh || !supportCuff?.isSkinnedMesh)) {
        throw new Error('Missing support sleeve or cuff');
      }
      optional.set(id, prepareGun(THREE, source, id, node));
    }
    catch (error) { console.warn(`Three.js ${name} unavailable`, error); }
  }
  for (const [id, source] of Object.entries(roster)) {
    if (!source) continue;
    try {
      if (!supportSleeve?.isSkinnedMesh || !supportCuff?.isSkinnedMesh || !supportHandRig) {
        throw new Error('Missing support arm rig');
      }
      optional.set(id, prepareRosterWeapon(THREE, source, id));
    } catch (error) { console.warn(`Three.js ${id} unavailable`, error); }
  }
  const guns = [...optional.values()];
  const canvas = document.createElement('canvas');
  canvas.id = 'sz-roster-viewmodel';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'fixed', inset: '0', width: '100%', height: '100%',
    pointerEvents: 'none', zIndex: '1', display: 'none'
  });

  let renderer, scene, camera, model, flash, rightHandOccluder, authoredRig, authoredBreacher, authoredWarden, authoredKnife, testState;
  let armForearm, armSleeve, armElbow, armUpperArm, armCuff, straightSleeveGeometry, kestrelSleeveGeometry;
  let lost = false, disposed = false, visible = false, sceneLight = null, handLife = null, tunedFor = null;
  const gradeOn = {value: 0}, tuned = new WeakSet();
  let width, height;
  const geometries = new Set();
  const materials = new Set();
  const skeletons = new Set();
  for (const root of [asset, ...guns.map(gun => gun.root)]) {
    root.traverse(object => {
      if (object.geometry) geometries.add(object.geometry);
      if (object.material) {
        for (const material of [].concat(object.material)) materials.add(material);
      }
      if (object.skeleton) skeletons.add(object.skeleton);
    });
  }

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
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    for (const skeleton of skeletons) skeleton.dispose();
    renderer?.dispose();
  }

  try {
    renderer = new THREE.WebGLRenderer({
      canvas, alpha: true, antialias: true, powerPreference: 'low-power'
    });
    renderer.setClearColor(0, 0);
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(60, 1, 0.02, 10);
    model = new THREE.Group();
    model.matrixAutoUpdate = false;
    scene.add(model);
    model.add(asset);
    for (const gun of guns) {
      gun.root.visible = false;
      model.add(gun.root);
    }
    if (supportSleeve && supportCuff) {
      // Keep the cuff and sleeve on the same straight segment while the glove rotates at the wrist.
      const sleeveMaterial = supportSleeve.material.clone();
      sleeveMaterial.vertexColors = false;
      sleeveMaterial.color.setRGB(.071, .075, .060);
      const cuffMaterial = supportCuff.material.clone();
      cuffMaterial.vertexColors = false;
      cuffMaterial.color.setRGB(.019, .023, .018);
      materials.add(sleeveMaterial);
      materials.add(cuffMaterial);
      straightSleeveGeometry = new THREE.CylinderGeometry(.039, .066, 1, 16);
      // Taper from the elbow to the wrist, with shallow folds where the cuff gathers the fabric.
      const sleeveProfile = [[.066, -.5], [.066, -.39], [.063, -.27], [.056, -.10],
        [.051, .08], [.045, .23], [.046, .28], [.041, .35], [.043, .40], [.039, .5]];
      kestrelSleeveGeometry = new THREE.LatheGeometry(
        sleeveProfile.map(([radius, y]) => new THREE.Vector2(radius, y)), 20
      );
      const elbowGeometry = new THREE.SphereGeometry(.066, 16, 10);
      const upperArmGeometry = new THREE.CylinderGeometry(.066, .085, 1, 16);
      const cuffProfile = [[0, -.055], [.041, -.055], [.042, -.046], [.037, -.005],
        [.034, .010], [.023, .024], [0, .032]];
      const cuffGeometry = new THREE.LatheGeometry(cuffProfile.map(([r, y]) => new THREE.Vector2(r, y)), 16);
      geometries.add(straightSleeveGeometry);
      geometries.add(kestrelSleeveGeometry);
      geometries.add(cuffGeometry);
      geometries.add(elbowGeometry);
      geometries.add(upperArmGeometry);
      armForearm = new THREE.Group();
      armForearm.name = 'BreacherSupportForearm';
      armForearm.visible = false;
      armSleeve = new THREE.Mesh(straightSleeveGeometry, sleeveMaterial);
      armElbow = new THREE.Mesh(elbowGeometry, sleeveMaterial);
      armElbow.name = 'BreacherSupportElbow';
      armElbow.visible = false;
      armUpperArm = new THREE.Mesh(upperArmGeometry, sleeveMaterial);
      armUpperArm.visible = false;
      armCuff = new THREE.Mesh(cuffGeometry, cuffMaterial);
      armForearm.add(armSleeve, armCuff);
      model.add(armForearm, armElbow, armUpperArm);
    }
    const hemiLight = new THREE.HemisphereLight(0xffeed9, 0x647383, 2);
    scene.add(hemiLight);
    const light = new THREE.DirectionalLight(0xffeed9, 2.2);
    light.position.set(-1, 2, 1);
    scene.add(light, light.target);
    sceneLight = createSceneLight(THREE, hemiLight, light);   // map light where the player stands (scene-light.js)
    // Soft studio reflections, only for gun assets that ask for them (userData.envIntensity); others look as before.
    const reflective = guns.filter(gun => typeof gun.root.userData.envIntensity === 'number');
    if (reflective.length) {
      const envScene = new THREE.Scene();
      const dome = new THREE.SphereGeometry(10, 24, 12), shade = [];
      const sky = new THREE.Color(0xffe6c8), ground = new THREE.Color(0x3a3f47), pos = dome.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const k = THREE.MathUtils.clamp(pos.getY(i) / 10 * .5 + .5, 0, 1), c = ground.clone().lerp(sky, k * k);
        shade.push(c.r, c.g, c.b);
      }
      dome.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3));
      envScene.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.BackSide})));
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshBasicMaterial({color: 0xffffff}));
      panel.position.set(-3, 6, 3); panel.lookAt(0, 0, 0); envScene.add(panel);   // key highlight, from the sun side
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envMap = pmrem.fromScene(envScene, .04).texture;
      pmrem.dispose(); dome.dispose(); panel.geometry.dispose();
      for (const gun of reflective) {
        gun.root.traverse(object => {
          for (const material of [].concat(object.material || [])) {
            if (!material.isMeshStandardMaterial) continue;
            material.envMap = envMap; material.envMapIntensity = gun.root.userData.envIntensity; material.needsUpdate = true;
          }
        });
      }
    }
    if (authoredHands) { authoredRig = createRosterArms(THREE, {scene, authored:authoredHands}); handLife = createHandLife(THREE, authoredRig.root); }   // small finger and wrist motion on the finished pose (hand-life.js)
    if (wardenAuthored) {
      authoredWarden=createWardenViewmodel(THREE,{
        scene,source:wardenAuthored.source,motion:wardenAuthored.motion,arms:authoredRig,geometries,materials
      });
    }
    if (knifeAuthored && authoredRig) {
      authoredKnife=createKnifeViewmodel(THREE,{
        scene,source:knifeAuthored.source,motion:knifeAuthored.motion,arms:authoredRig,geometries,materials
      });
    }
    if (breacherReload && optional.has('sg')) {
      authoredBreacher=createAuthoredBreacher(THREE,{
        scene,source:breacherReload,gun:optional.get('sg').root,geometries,materials,skeletons
      });
    }

    flash = new THREE.Mesh(
      new THREE.BoxGeometry(0.044, 0.044, 0.073),
      new THREE.MeshBasicMaterial({color: 0xffc058})
    );
    geometries.add(flash.geometry);
    materials.add(flash.material);
    flash.position.copy(muzzlePosition);
    flash.position.z -= 0.036;
    flash.rotation.z = Math.PI / 4;
    model.add(flash);

    for (const gun of guns) {
      if (!gun.muzzle) continue;
      // Guns that describe their brake get the full blast (flame, side jets, light, smoke) instead of the flash box.
      const blastSpec = gun.root.userData.muzzleBlast;
      if (blastSpec) {
        try { gun.blast = createMuzzleBlast(THREE, {root: gun.root, spec: blastSpec, scene, geometries, materials}); continue; }
        catch (error) { console.warn(`Muzzle blast unavailable for ${gun.weapon}`, error); }
      }
      const [fw, fh, fd] = gun.flashSize;
      gun.flash = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, fd), new THREE.MeshBasicMaterial({color: 0xffc058}));
      geometries.add(gun.flash.geometry);
      materials.add(gun.flash.material);
      gun.flash.position.copy(gun.muzzle);
      gun.flash.position.z -= fd * gun.flashLead;
      gun.flash.rotation.z = Math.PI / 4;
      gun.flash.visible = false;
      if (gun.flashOverHands) {
        gun.flash.material.depthTest = false;
        gun.flash.renderOrder = 10;
      }
      if (gun.slide) {
        gun.flash.position.set(0, 0, -fd * gun.flashLead);
        gun.root.getObjectByName('Muzzle').add(gun.flash);
      } else {
        model.add(gun.flash);
      }
    }

    if (optional.has('pis')) {
      // Match the legacy sidearm hand's depth.
      const handBoxes = [[0, -.045, -.13, .09, .09, .1], [0, -.035, -.17, .095, .03, .03], [0, -.04, -.04, .08, .08, .06],
        [0, -.06, .01, .125, .12, .04], [0, -.06, .03, .12, .12, .2]];
      const occluderMaterial = new THREE.MeshBasicMaterial({colorWrite: false});
      materials.add(occluderMaterial);
      const makeHandOccluder = () => {
        const group = new THREE.Group();
        for (const [x, y, z, sx, sy, sz] of handBoxes) {
          const geometry = new THREE.BoxGeometry(sx, sy, sz);
          geometries.add(geometry);
          const mesh = new THREE.Mesh(geometry, occluderMaterial);
          mesh.position.set(x, y + sy / 2, z);
          mesh.renderOrder = -1;
          group.add(mesh);
        }
        group.rotation.x = .3;
        group.visible = false;
        model.add(group);
        return group;
      };
      rightHandOccluder = makeHandOccluder();
      rightHandOccluder.position.set(0, -.12, .18);
    }

    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
    worldCanvas.insertAdjacentElement('afterend', canvas);
  } catch (error) {
    dispose();
    throw error;
  }

  function poseBreacher(gun, pose) {
    const smooth = THREE.MathUtils.smoothstep;
    const t = pose.reloadProgress;
    const handlingShells = pose.reloadRounds > 0 && t > 0;
    let pinch = 0;
    gripWrist.position.copy(gripRest).addScaledVector(upAxis, -.019);
    gripWrist.position.x -= .010;
    gripWrist.position.z += .008;
    gripWrist.quaternion.copy(breacherGripTurn);
    supportWrist.position.copy(breacherSupport);
    supportWrist.quaternion.copy(breacherSupportTurn);
    gun.shell.visible = false;

    if (handlingShells) {
      const reach = smooth(t, .02, .18) * (1 - smooth(t, .86, .99));
      supportWrist.position.lerp(supply, reach);
      supportWrist.quaternion.slerp(breacherLoadTurn, reach);
      const loading = (t - .18) / .68;
      if (loading >= 0 && loading < 1) {
        const cycle = (loading * pose.reloadRounds) % 1;
        const press = smooth(cycle, .51, .72);
        const lift = smooth(cycle, 0, .51) * (1 - smooth(cycle, .72, 1));
        loadWrist.copy(gun.port).sub(shellWorldOffset);
        loadWrist.y += THREE.MathUtils.lerp(-.025, .012, press);
        loadWrist.z += THREE.MathUtils.lerp(.034, -.013, press);
        supportWrist.position.lerpVectors(supply, loadWrist, lift);
        // The prop travels with the fingers and disappears only after it enters the receiver.
        gun.shell.visible = cycle < .72;
        pinch = (1 - smooth(cycle, .68, .84)) * smooth(lift, 0, .22);
      }
    }

    for (const finger of magazineGrip) {
      finger.joint.position.lerpVectors(finger.restPosition, finger.position, pinch);
      finger.joint.quaternion.slerpQuaternions(finger.restRotation, finger.rotation, pinch);
    }
    if (gun.shell.visible) {
      gun.shell.position.copy(shellInHand).applyQuaternion(supportWrist.quaternion).add(supportWrist.position);
      gun.shell.quaternion.copy(supportWrist.quaternion).multiply(shellTurn);
    }

    fitArms(pose, 0);
  }

  // Straight forearm between the cuff and elbow, then elbow and upper arm up to a fixed shoulder.
  // `drop` (0-1) lowers the support elbow toward the reload pose as the hand leaves the handguard.
  function fitArms(pose, drop, supportFit, gripFit) {
    const smooth = THREE.MathUtils.smoothstep;
    const roll = pose.viewmodelRoll || 0;
    for (const {elbow, wrist, fit, restAxis, restRotation} of armRigs) {
      elbow.position.copy((elbow === supportElbow ? supportFit : gripFit) || fit);
      if (elbow === supportElbow) {
        elbow.position.y -= .09 * pose.ads;
        elbow.position.lerp(breacherReloadElbow, Math.max(smooth(Math.abs(roll), 0, .90), drop));
      }
      elbow.position.applyAxisAngle(forwardAxis, -roll);
      armDirection.subVectors(elbow.position, wrist.position).normalize();
      elbow.quaternion.setFromUnitVectors(restAxis, armDirection).multiply(restRotation);
    }
    fitSupportSleeve(breacherShoulder, roll);
  }

  function fitSupportSleeve(shoulder, roll, wristFollow = 0) {
    if (!armForearm) return;
    cuffCenter.copy(cuffOffset).applyQuaternion(supportWrist.quaternion).add(supportWrist.position);
    armDirection.subVectors(cuffCenter, supportElbow.position);
    const length = armDirection.length();
    armForearm.position.copy(cuffCenter);
    armForearm.quaternion.setFromUnitVectors(upAxis, armDirection.normalize());
    // The cuff follows the wrist partway while the sleeve follows the forearm.
    cuffDirection.subVectors(supportWrist.position, cuffCenter).normalize();
    cuffAim.setFromUnitVectors(upAxis, cuffDirection);
    armCuff.quaternion.copy(armForearm.quaternion).invert().multiply(cuffAim);
    armCuff.quaternion.slerp(cuffNeutral, 1 - wristFollow);
    armSleeve.position.y = -(length + .035) / 2;
    armSleeve.scale.y = length - .035;
    armElbow.position.copy(supportElbow.position);
    shoulderCenter.copy(shoulder).applyAxisAngle(forwardAxis, -roll);
    armDirection.subVectors(supportElbow.position, shoulderCenter);
    armUpperArm.position.lerpVectors(supportElbow.position, shoulderCenter, .5);
    armUpperArm.scale.y = armDirection.length();
    armUpperArm.quaternion.setFromUnitVectors(upAxis, armDirection.normalize());
  }

  // Longshot: the support hand rests on the fore-end, then follows the magazine through the reload.
  // The hand is on the magazine whenever the magazine is drawn; while the old one is hidden it fetches the new one.
  // Per-rifle support-hand fit: wrist on the fore-end, wrist offset from the magazine centre when it holds the magazine,
  // and where the support elbow sits at idle. Each rifle is measured against its own fore-end and magazine.
  const scopedFit = {
    dmr: {support: [-.018, -.078, -.43], turn: 1.2, grasp: [-.052, -.052, -.012], elbow: [-.27, -.075, -.05]},
    dmr2: {support: [-.018, -.072, -.40], turn: 1.2, grasp: [-.052, -.052, -.012], elbow: [-.27, -.075, -.05]},
    snp2: {support: [-.02, -.056, -.46], forearm: [-.45, -.80, .40], upperArm: [-.50, -.62, .60], turn: 1.12, grasp: [-.060, -.056, -.012], elbow: [-.29, -.08, -.04]}
  };
  for (const fit of Object.values(scopedFit)) {
    fit.support = new THREE.Vector3(...fit.support);
    fit.grasp = new THREE.Vector3(...fit.grasp);
    fit.elbow = new THREE.Vector3(...fit.elbow);
    fit.turn = new THREE.Quaternion().setFromAxisAngle(forwardAxis, fit.turn).multiply(supportRotation);
  }
  const longshotPouch = new THREE.Vector3(-.20, -.46, .02);
  const longshotWrist = new THREE.Vector3();
  const longshotMag = new THREE.Vector3();
  function poseLongshot(gun, pose, drop) {
    const fit = scopedFit[gun.weapon];
    const smooth = THREE.MathUtils.smoothstep;
    const t = pose.reloadProgress;
    gripWrist.position.copy(gripRest).addScaledVector(upAxis, -.019);
    gripWrist.position.x -= .010;
    gripWrist.position.z += .008;
    gripWrist.quaternion.copy(breacherGripTurn);
    supportWrist.position.copy(fit.support);
    supportWrist.quaternion.copy(fit.turn);
    let grasp = 0, away = 0;
    if (t > 0) {
      const [standard] = gun.lengths || [.1];
      longshotMag.copy(gun.magazineRest).add(gun.rig.position);
      longshotMag.y -= standard / 2;
      longshotWrist.copy(longshotMag).add(fit.grasp);
      const take = smooth(t, .03, .22) * (1 - smooth(t, .8, .93));
      // Away to the pouch while the old magazine is hidden, back to the rig as the new one appears.
      away = smooth(t, .3, .4) * (1 - smooth(t, .48, .55));
      grasp = take;
      supportWrist.position.lerp(longshotWrist, take);
      supportWrist.position.lerp(longshotPouch, away);
      supportWrist.quaternion.slerp(supportRotation, Math.max(take, away));
    }
    for (const finger of magazineGrip) {
      finger.joint.position.lerpVectors(finger.restPosition, finger.position, grasp);
      finger.joint.quaternion.slerpQuaternions(finger.restRotation, finger.rotation, grasp);
    }
    fitArms(pose, Math.max(grasp * .35, away), fit.elbow);
  }

  const rosterSupportFit = new THREE.Vector3(), rosterGripFit = new THREE.Vector3();
  const rosterIdleWrist = new THREE.Vector3(), rosterReloadWrist = new THREE.Vector3();
  const rosterSupportOffset = new THREE.Vector3(-.015, -.053, -.012);
  const rosterPinch = new THREE.Vector3(.071, -.002, .029);
  function pointFor(node, target = new THREE.Vector3()) {
    return model.worldToLocal(node.getWorldPosition(target));
  }
  const p90Cant = new THREE.Matrix4(), p90Cant2 = new THREE.Matrix4(), p90Pos = new THREE.Vector3(), p90Scale = new THREE.Vector3();
  const p90Q = new THREE.Quaternion(), p90Turn = new THREE.Quaternion(), p90Sway = new THREE.Quaternion();
  const p90Sample = {qa: new THREE.Quaternion(), qb: new THREE.Quaternion()};
  const P90_MAG = new THREE.Vector3(0, .048, -.026), p90Target = new THREE.Vector3();
  const P90_VIEW = new THREE.Vector3(0, 0, 0);   // framing offset on top of the clip's eye-relative pose
  function poseRoster(gun, pose) {
    const take = animateRosterWeapon(THREE, gun, pose, pointFor);
    const support = gun.left || take > 0;
    supportHandRig.visible = armForearm.visible = armElbow.visible = armUpperArm.visible = !!support;
    pointFor(gun.right, gripWrist.position).add(rightGripOffset);
    gripWrist.quaternion.copy(breacherGripTurn);
    pointFor(gun.elbowRight, rosterGripFit);
    if (gun.left) {
      pointFor(gun.left, rosterIdleWrist).add(rosterSupportOffset);
      pointFor(gun.elbowLeft, rosterSupportFit);
      rosterSupportFit.y = Math.max(-.17, rosterSupportFit.y);
      rosterSupportFit.z = Math.min(.07, rosterSupportFit.z);
    } else {
      rosterIdleWrist.copy(supply);
      rosterSupportFit.copy(breacherReloadElbow);
    }
    supportWrist.quaternion.slerpQuaternions(breacherSupportTurn, breacherLoadTurn, take);
    supportWrist.position.copy(rosterIdleWrist);
    if (take && gun.reloadGrip) {
      loadWrist.copy(rosterPinch).applyQuaternion(supportWrist.quaternion);
      pointFor(gun.reloadGrip, rosterReloadWrist).sub(loadWrist);
      supportWrist.position.lerp(rosterReloadWrist, take);
    }
    for (const finger of magazineGrip) {
      finger.joint.position.lerpVectors(finger.restPosition, finger.position, take);
      finger.joint.quaternion.slerpQuaternions(finger.restRotation, finger.rotation, take);
    }
    fitArms(pose, take * .6, rosterSupportFit, rosterGripFit);
    return take;
  }

  function previewProfile(gun) {
    if (SCOPED.has(gun.weapon)) {
      const fit = scopedFit[gun.weapon];
      return {leftRotation: fit.turn, rightRotation: breacherGripTurn, leftElbow: fit.forearm, leftShoulder: fit.upperArm};
    }
    if (gun.weapon === 'ar') {
      // VK-12: the support hand is fitted to the 727's handguard (palm against its underside, fingers curled until
      // they touch its side) and the forearm is angled toward the camera so it leaves the frame.
      return {leftRotation: breacherSupportTurn, rightRotation: breacherGripTurn,
        supportGrip: {pad: .012, margin: .004, wristRoll: 8}, elbowPull: {dir: [-.25, -.75, .6], w: .9}};
    }
    if (gun.weapon === 'smg') {
      const t = globalThis.__vmTune?.smg || {};
      return {leftRotation: breacherSupportTurn, rightRotation: breacherGripTurn,
        supportGrip: {pad: .012, margin: .004, wristRoll: 8, thumbOff: .0015, ...t.grip}, elbowPull: {dir: [-.25, -.75, .6], w: .9, ...t.pull}};
    }
    return {leftRotation: breacherSupportTurn, rightRotation: breacherGripTurn};
  }

  const alignSights = createSightAlignment(THREE);
  const sightPairs = new Map();
  for (const gun of guns) {
    const rear = gun.root.getObjectByName('Sight');
    const front = gun.root.getObjectByName('SightFront');
    if (!rear || !front) continue;
    if (gun.weapon === 'smg4' && gun.root.getObjectByName('SightGlow')) {
      const glow = gun.root.getObjectByName('SightGlow');
      glow.geometry.computeBoundingBox();
      const frontPost = new THREE.Object3D();
      glow.geometry.boundingBox.getCenter(frontPost.position);
      glow.add(frontPost);
      sightPairs.set(gun, [rear, frontPost]);
    } else {
      sightPairs.set(gun, [rear, front]);
    }
  }

  function render(pose) {
    if (disposed || lost) return false;
    if (sceneLight) { sceneLight.update(camera); gradeOn.value = sceneLight.grade() ? 1 : 0; }
    if (canvas.style.filter) canvas.style.filter = '';
    if (globalThis.__vmTune?.wear != null) wearOn.value = globalThis.__vmTune.wear;
    if (tunedFor !== pose.weapon) { tuneMaterials(THREE, scene, gradeOn, tuned); tunedFor = pose.weapon; }
    const gun = optional.get(pose.weapon);
    const useWarden=pose.weapon==='rev'&&!!authoredWarden;
    const useKnife=pose.weapon==='kn'&&!!authoredKnife;
    if (pose.weapon && pose.weapon !== 'ar' && !gun && !useWarden && !useKnife) return false;

    // Follow the world's render scale, including the lower-resolution graphics setting.
    const w = Math.max(1, worldCanvas.width);
    const h = Math.max(1, worldCanvas.height);
    if (w !== width || h !== height) {
      width = w;
      height = h;
      renderer.setSize(w, h, false);
    }
    if (pose.aspect !== camera.aspect) {
      camera.aspect = pose.aspect;
      camera.updateProjectionMatrix();
    }

    canvas.style.opacity = pose.fade >= 0 && pose.fade < 1 ? String(pose.fade) : '';
    const useAuthored=pose.weapon==='sg'&&authoredBreacher;
    if (authoredBreacher) authoredBreacher.framing.visible=!!useAuthored;
    authoredWarden?.setVisible(useWarden);
    authoredKnife?.setVisible(useKnife);
    model.visible=!useAuthored&&!useWarden&&!useKnife;
    if (authoredRig) authoredRig.setVisible(!useAuthored);
    if (useAuthored||useWarden||useKnife) {
      if (useAuthored) gun.root.visible=true;
      testState=(useKnife?authoredKnife:useWarden?authoredWarden:authoredBreacher).renderPose(pose,camera);
      if (useWarden) handLife?.apply(camera);
      renderer.render(scene,camera);
      gradeOn.value = 0;
      handLife?.restore();
      if (lost || renderer.getContext().isContextLost()) {
        show(false);
        return false;
      }
      if (testState) testState.glError=renderer.getContext().getError();
      show(true);
      return true;
    }
    model.matrix.fromArray(pose.matrix);
    // One weapon at a time: the other model and its flash are not drawn.
    const breacherActive = pose.weapon === 'sg' || SCOPED.has(pose.weapon) || !!gun?.mode;
    asset.visible = !gun || (pose.weapon === 'smg' && !gun.mode) || breacherActive;
    rifle.visible = !gun;
    if (supportHandRig) supportHandRig.visible = true;
    if (armForearm) {
      const fittedSupportArm = !gun || breacherActive;
      supportSleeve.visible = !fittedSupportArm;
      supportCuff.visible = !fittedSupportArm;
      armSleeve.geometry = gun ? straightSleeveGeometry : kestrelSleeveGeometry;
      armForearm.visible = fittedSupportArm;
      armElbow.visible = fittedSupportArm;
      armUpperArm.visible = fittedSupportArm;
    }
    if (asset.visible && !breacherActive) {
      gripWrist.quaternion.copy(gripRotation);
      for (const {elbow, restPosition, restRotation} of armRigs) {
        elbow.position.copy(restPosition);
        elbow.quaternion.copy(restRotation);
      }
    }
    for (const other of guns) {
      other.root.visible = other === gun;
      if (other.flash) other.flash.visible = false;
      if (other.blast && other !== gun) other.blast.hide();
      // several attachments can share a part (every optic shows the flat-top rail): hide all, then show the fitted ones
      for (const [, node] of other.attachmentNodes || []) node.visible = false;
      for (const [key, node] of other.attachmentNodes || []) if ((pose.attachments || []).includes(key)) node.visible = true;
      for (const [, nodes] of other.attachmentHides || []) for (const node of nodes) node.visible = true;
      for (const [key, nodes] of other.attachmentHides || []) {
        if ((pose.attachments || []).includes(key)) for (const node of nodes) node.visible = false;
      }
    }
    flash.visible = false;
    if (rightHandOccluder) rightHandOccluder.visible = pose.weapon === 'pis';

    if (gun) {
      if (authoredRig) {
        model.matrix.elements[12] -= .035*(1-pose.ads);
        model.matrix.elements[13] += .036*(1-pose.ads);
        model.matrix.elements[14] += .143*(1-pose.ads)+.025*pose.ads;
      }
      // Keep each existing optic aligned to the game's aim point.
      const fitted = (gun.attachmentSights || []).find(([key]) => (pose.attachments || []).includes(key));
      if (gun.mode !== 'melee') model.matrix.elements[13] += 0.75 * (pose.legacySightY - (fitted ? fitted[2] : gun.sightY)) * pose.ads;
      if (gun.weapon === 'snp2') {
        // Hold the long rifle closer at hip and sprint so the support forearm runs out of frame; ADS is unchanged.
        model.matrix.elements[13] -= .015 * (1 - pose.ads);
        model.matrix.elements[14] += .08 * (1 - pose.ads);
      }
      if (gun.weapon === 'smg4') {
        // Pull the ADS model forward to leave room around the rear sight in the frame.
        model.matrix.elements[14] -= .105 * pose.ads;
        const rt = pose.reloadProgress;
        gun.clipSample = gun.clip && rt > 0 ? sampleP90Clip(THREE, gun.clip, rt, p90Sample) : null;
        if (gun.clipSample) {
          // The clip was animated for a camera at the character's eyes: blend from our hip pose
          // into the clip's eye-relative gun pose, and back out at the end.
          const ss = THREE.MathUtils.smoothstep, w = ss(rt, 0, .08) * (1 - ss(rt, .92, 1)), v = gun.clipSample.v;
          model.matrix.decompose(p90Pos, p90Q, p90Scale);
          const m = p90Scale.x;
          p90Pos.lerp(p90Target.set(v[4] * m + P90_VIEW.x, v[5] * m + P90_VIEW.y, v[6] * m + P90_VIEW.z), w);
          p90Q.slerp(p90Sway.fromArray(v, 0), w);
          model.matrix.compose(p90Pos, p90Q, p90Scale);
        }
      }
      if (gun.weapon === 'ar') {
        const optic = (gun.attachmentSights || []).find(([key]) => (pose.attachments || []).includes(key));
        if (optic) {
          // An optic's window sits further forward than the carry-handle aperture: bring the rifle back so the
          // eye is about as far behind the window as it was behind the aperture (plus the optic's own relief).
          const ironRear = gun.root.getObjectByName('Sight').position.z, rear = optic[1][0].position.z;
          model.matrix.elements[14] += (ironRear - rear - (OPTIC_RELIEF[optic[0]] ?? .02)) * pose.ads;
        } else {
          // Room around the carry-handle aperture when aiming.
          model.matrix.elements[14] -= .12 * pose.ads;
        }
      }
      if (gun.weapon === 'smg') {
        // MP5: muzzle raised a little at the hip (about the pistol grip), and room in front of the eye for the
        // rear diopter drum when aiming (it sits further back than the M4's carry-handle aperture)
        const g = gun.right.position, tune = globalThis.__vmTune?.smg || {}, hip = tune.hip || MP5_HIP;
        model.matrix.multiply(p90Cant.makeTranslation(g.x, g.y, g.z)).multiply(p90Cant2.makeRotationX((tune.pitch ?? MP5_HIP_PITCH) * (1 - pose.ads)))
          .multiply(p90Cant.makeTranslation(-g.x, -g.y, -g.z));
        model.matrix.elements[14] -= MP5_ADS_ROOM * pose.ads;
        // its receiver stands taller over the grip than the M4's: at the hip sit it lower and a little further out
        model.matrix.elements[12] += hip[0] * (1 - pose.ads);
        model.matrix.elements[13] += hip[1] * (1 - pose.ads);
        model.matrix.elements[14] += hip[2] * (1 - pose.ads);
      }
      if (gun.authored && authoredRig?.sampleReload) {
        // The glove file's own M4 reloads (Reload with a round chambered, Reload_Empty when dry), carried onto this rifle.
        const rt = pose.reloadProgress;
        const tuneZ = globalThis.__vmTune?.[gun.weapon]?.supportZ;   // dev: try another support palm spot
        if (!gun.packCal || (tuneZ !== undefined && tuneZ !== gun.packCal.supportZ)) {
          gun.packCal = authoredRig.calibrateAuthored(gun.propRest, gun.length, gun.bodyPoints,
            tuneZ !== undefined ? {...gun.handShift, supportZ: tuneZ, handguard: globalThis.__vmTune[gun.weapon].handguard || gun.handShift.handguard} : gun.handShift);
          gun.authoredIdle = null;
        }
        authoredRig.useCalibration(gun.packCal);
        // Outside reloads the support hand holds the pack's own idle grip (the clips' first frame).
        gun.authoredSample = rt > 0 ? authoredRig.sampleReload(pose.loaded ? 'Reload' : 'Reload_Empty', rt)
          : (gun.authoredIdle ||= authoredRig.sampleReload('Reload', 0));
        const a = gun.authoredSample;
        if (a) {
          const ss = THREE.MathUtils.smoothstep, w = ss(rt, 0, .06) * (1 - ss(rt, .94, 1));
          const generic = Math.sin(Math.PI * Math.min(1, rt));
          model.matrix.multiply(p90Cant.makeRotationX(-.6 * generic));   // undo e_render's generic reload tilt
          model.matrix.elements[13] += .1 * generic;
          model.matrix.decompose(p90Pos, p90Q, p90Scale);
          p90Sway.identity().slerp(a.gunQ, w);
          p90Turn.copy(p90Q).invert().multiply(p90Sway).multiply(p90Q);
          const c = gun.propRest;
          model.matrix.multiply(p90Cant.makeTranslation(c.x, c.y, c.z)).multiply(p90Cant.makeRotationFromQuaternion(p90Turn))
            .multiply(p90Cant.makeTranslation(-c.x, -c.y, -c.z));
          model.matrix.elements[12] += p90Scale.x * a.gunP.x * w;
          model.matrix.elements[13] += p90Scale.x * a.gunP.y * w;
          model.matrix.elements[14] += p90Scale.x * a.gunP.z * w;
        }
      }
      if (gun.weapon === 'lmg' || gun.weapon === 'lmg2') {
        // Give the stock camera clearance while keeping the irons on the existing aim line.
        const reloadLift = .12 * Math.sin(Math.PI * pose.reloadProgress);
        model.matrix.elements[13] += reloadLift - .045 * (1 - pose.ads);
        model.matrix.elements[14] -= .11 + .20 * pose.ads;
      }
      model.matrixWorldNeedsUpdate = true;
      const t = pose.reloadProgress;
      let drop = 0;
      if (gun.mode) gun.supportGrasp = poseRoster(gun, pose);
      else if (gun.rig) {
        // The game owns the reload timing. Match its detachable magazine motion.
        drop = t <= 0 ? 0
        : t < 0.3 ? -((t / 0.3) ** 2) * 0.5
          : t < 0.55 ? -0.5
            : t < 0.8 ? -0.5 * (1 - (t - 0.55) / 0.25) : 0;
        gun.rig.position.set(0, drop * 0.9, drop * 0.05);
        gun.rig.rotation.x = drop * -0.15;
        gun.magazine.visible = !(t > 0.3 && t < 0.55);
        if (gun.lengths && gun.magazineBody) {
          const [standard, extended] = gun.lengths;
          const stretch = pose.extendedMagazine ? extended / standard : 1;
          gun.magazineBody.scale.y = stretch;
          if (gun.magazinePlate) gun.magazinePlate.position.y = -(stretch - 1) * standard;
        }
      } else poseBreacher(gun, pose);
      if (gun.flash) gun.flash.visible = pose.flash;
      if (gun.blast) gun.blast.update(pose, camera);
      if (SCOPED.has(pose.weapon)) poseLongshot(gun, pose, drop);
      if (pose.weapon === 'smg' && !gun.mode) {
        const reach = THREE.MathUtils.smoothstep(t, .05, .3)
          * (1 - THREE.MathUtils.smoothstep(t, .59, .88));
        gripWrist.position.copy(gripRest);
        gripWrist.position.x += .012;
        gripWrist.position.z -= .016;
        supportWrist.position.lerpVectors(hornetSupport, hornetMagazine, reach);
        supportWrist.position.y += drop * .3 * reach;
        supportWrist.quaternion.slerpQuaternions(hornetSupportTurn, supportRotation, reach);
        for (const hand of magazineGrip) {
          hand.joint.position.lerpVectors(hand.restPosition, hand.position, reach);
          hand.joint.quaternion.slerpQuaternions(hand.restRotation, hand.rotation, reach);
        }
      }
    } else {
      // Use the authored sight height and 0.56-unit eye distance at the game's 0.75 scale.
      model.matrix.elements[13] += 0.75 * (pose.legacySightY - sightY) * pose.ads;
      model.matrix.elements[14] += (-0.42 - pose.legacyAimZ) * pose.ads;
      model.matrixWorldNeedsUpdate = true;
      // The game owns reload timing and ammo. Drive only the visible hand and magazine here.
      const t = pose.reloadProgress;
      const reach = THREE.MathUtils.smoothstep(t, 0, 0.23)
        * (1 - THREE.MathUtils.smoothstep(t, 0.81, 1));
      const pull = THREE.MathUtils.smoothstep(t, 0.23, 0.45)
        * (1 - THREE.MathUtils.smoothstep(t, 0.56, 0.81));
      magazine.scale.y = magazineScale * (pose.extendedMagazine ? 1 : 0.76);
      magazine.position.copy(magazineRest).addScaledVector(magazineDrop, pull);
      magazine.rotation.x = startRotation - pull * 0.28;
      magazine.visible = t < 0.46 || t > 0.55;
      const handguardHold = pose.foregrip === false;
      if (kestrelForegrip) kestrelForegrip.visible = !handguardHold;
      // Keep the hand on the grip and fit the sleeve from the cuff back to the elbow.
      gripWrist.position.copy(gripRest);
      kestrelSupport.copy(handguardHold ? kestrelHandguard : wristRest);
      kestrelSupportTurn.copy(handguardHold ? kestrelHandguardTurn : supportRotation);
      supportWrist.quaternion.slerpQuaternions(kestrelSupportTurn, supportRotation, reach);
      supportWrist.position.copy(kestrelSupport)
        .lerp(magazineTarget.copy(wristRest).add(moveToMagazine), reach)
        .addScaledVector(magazineDrop, pull);
      const roll = pose.viewmodelRoll || 0;
      supportElbow.position.lerpVectors(kestrelHipElbow, kestrelAimElbow, pose.ads)
        .lerp(kestrelReloadElbow, reach).applyAxisAngle(forwardAxis, -roll);
      fitSupportSleeve(kestrelShoulder, roll, .3);
      for (const grip of magazineGrip) {
        grip.joint.position.lerpVectors(grip.restPosition, grip.position, reach);
        grip.joint.quaternion.slerpQuaternions(grip.restRotation, grip.rotation, reach);
      }
      flash.visible = pose.flash;
    }
    const fittedSights = gun && (gun.attachmentSights || []).find(([key]) => (pose.attachments || []).includes(key));
    const sights = fittedSights ? fittedSights[1] : sightPairs.get(gun);
    if (sights) alignSights(model, ...sights, pose.ads, pose.reloadProgress);
    if (gun && authoredRig) {
      scene.updateMatrixWorld(true);
      authoredRig.pose(model,supportWrist,gripWrist,previewProfile(gun),{
        progress:pose.reloadProgress,singleHand:gun.weapon==='rev', mode:gun.mode || gun.weapon,
        grasp:gun.supportGrasp || 0,rightGrip:gun.right,supportAnchor:gun.left, p90:gun.p90, authored:gun.authoredSample, clipLeft:gun.clipSample?.h, clipFirst:gun.clip?.h[0], clipView:gun.root, clipT:pose.reloadProgress,
        reloadProp:gun.reloadGrip || gun.shell || gun.magazine
      });
      asset.visible = false;
      if (armForearm) armForearm.visible = armElbow.visible = armUpperArm.visible = false;
      if (rightHandOccluder) rightHandOccluder.visible = false;
      if (pose.debug) {
        const prop=gun.prop || gun.shell || gun.rig;
        const moving=gun.pivot;
        testState={
          weapon:gun.weapon, progress:pose.reloadProgress, reloadRounds:pose.reloadRounds,
          inside: gun.authored ? authoredRig.supportInside(gun.root) : null,
          supportFix: gun.authoredSample?.support ? {fix: gun.authoredSample.support.fix.toArray().map(v=>+v.toFixed(4)), ratio: +gun.authoredSample.support.ratio.toFixed(3), radius: +gun.authoredSample.support.radius.toFixed(4), theirR: +gun.authoredSample.support.theirR.toFixed(3), theirPalmR: +gun.authoredSample.support.theirPalmR.toFixed(3)} : null,
          palm:authoredRig.palm?.(gun.root), clipPalm:gun.clipSample ? (() => {
            const q=new THREE.Quaternion().fromArray(gun.clipSample.h,9);
            return {mid:new THREE.Vector3(1,0,0).applyQuaternion(q).toArray().map(v=>+v.toFixed(2)),
              normal:new THREE.Vector3(0,0,1).applyQuaternion(q).toArray().map(v=>+v.toFixed(2))};
          })() : null,
          propVisible:prop?.visible, propPosition:prop?.getWorldPosition(new THREE.Vector3()).toArray(),
          moving: moving?.quaternion.toArray(), elbows:authoredRig.elbows(camera),
          support:authoredRig.contact(camera), propScreen:prop ? (() => {
            const point=prop.getWorldPosition(new THREE.Vector3());
            const depth=point.z;
            point.project(camera);
            return [point.x,point.y,depth];
          })() : null
        };
      }
    }
    if (authoredRig) handLife?.apply(camera);
    renderer.render(scene, camera);
    gradeOn.value = 0;
    handLife?.restore();
    if (pose.debug && testState) testState.glError = renderer.getContext().getError();
    if (lost || renderer.getContext().isContextLost()) {
      show(false);
      return false;
    }
    show(true);
    return true;
  }

  const muzzlePoint = new THREE.Vector3();
  const muzzleTurn = new THREE.Quaternion();
  const barrelAxis = new THREE.Vector3();
  const muzzleNode = weapon => (weapon==='kn'&&authoredKnife ? authoredKnife.muzzle : weapon==='rev'&&authoredWarden ? authoredWarden.muzzle
    : optional.get(weapon)?.root.getObjectByName('Muzzle')) || muzzle;
  return {
    render, hide: () => show(false), dispose, getState: () => testState, debugRenderer: () => renderer, debugScene: () => scene, debugGrade: () => gradeOn,
    muzzlePosition: weapon => muzzleNode(weapon)?.getWorldPosition(muzzlePoint),
    barrelDirection: weapon => barrelAxis.set(0,0,-1).applyQuaternion(muzzleNode(weapon).getWorldQuaternion(muzzleTurn)),
    hasSidearm: optional.has('pis'), hasHornet: optional.has('smg'), hasBreacher: optional.has('sg'), hasLongshot: optional.has('dmr'),
    hasScoped: id => SCOPED.has(id) && optional.has(id),
    hasRoster: id => !!(id==='rev'&&authoredWarden)||!!(id==='kn'&&authoredKnife)||!!optional.get(id)?.mode,
    hasRosterMagazine: id => !!optional.get(id)?.lengths
  };
}
