import {dressArms} from './arm-skins.js';
export function createRosterArms(THREE, {scene, authored}) {
  const armScene = authored.scene;
  const fingers = {};
  for (const side of ['Left','Right']) {
    fingers[side] = ['Thumb','Index','Middle','Ring','Pinky'].flatMap(digit => [1,2,3].map(link => {
      const bone=armScene.getObjectByName(side+'Hand'+digit+link);
      return {bone,digit,open:bone.quaternion.clone()};
    }));
  }
  const idle = authored.animations.find(clip => clip.name === 'Idle');
  const mixer = new THREE.AnimationMixer(armScene);
  const idleAction = mixer.clipAction(idle);
  idleAction.play();
  mixer.update(0);
  armScene.updateMatrixWorld(true);
  const sourceCamera = armScene.getObjectByName('FPS_Camera');
  const hand = armScene.getObjectByName('Hand_Mesh');
  const gloves = new Set();
  hand.traverse(object => { if (object.isSkinnedMesh) gloves.add(object); });
  dressArms(THREE, [...gloves]);   // sleeve, gloves and skin colours to match the Veteran (arm-skins.js)
  armScene.traverse(object => {
    if (object.isMesh) object.visible = gloves.has(object);
    if (gloves.has(object)) object.frustumCulled = false;
  });
  const authorPosition = sourceCamera.getWorldPosition(new THREE.Vector3());
  const authorRotation = sourceCamera.getWorldQuaternion(new THREE.Quaternion()).invert();
  const mount = new THREE.Group();
  mount.scale.setScalar(.82);
  mount.quaternion.copy(authorRotation);
  mount.position.copy(authorPosition).negate().applyQuaternion(authorRotation).multiplyScalar(.82);
  mount.add(armScene);
  scene.add(mount);
  scene.updateMatrixWorld(true);

  const profiles = Object.fromEntries(['Left','Right'].map(side => {
    const upper = armScene.getObjectByName(side+'Arm');
    const elbow = armScene.getObjectByName(side+'ForeArm');
    const wrist = armScene.getObjectByName(side+'Hand');
    const p0 = upper.getWorldPosition(new THREE.Vector3());
    const p1 = elbow.getWorldPosition(new THREE.Vector3());
    const p2 = wrist.getWorldPosition(new THREE.Vector3());
    const rotation = wrist.getWorldQuaternion(new THREE.Quaternion());
    const middle = armScene.getObjectByName(side+'HandMiddle1').getWorldPosition(new THREE.Vector3()).sub(p2).normalize();
    const localContact = (digit,segment) => armScene.getObjectByName(side+'Hand'+digit+segment)
      .getWorldPosition(new THREE.Vector3()).sub(p2).applyQuaternion(rotation.clone().invert());
    const palm = localContact('Middle',1).lerp(localContact('Ring',1),.35);
    const pinch = localContact('Index',2).lerp(localContact('Thumb',2),.45);
    const pocket = localContact('Middle',2).lerp(localContact('Thumb',2),.50);
    const across = armScene.getObjectByName(side+'HandIndex1').getWorldPosition(new THREE.Vector3())
      .sub(armScene.getObjectByName(side+'HandPinky1').getWorldPosition(new THREE.Vector3()));
    const cross = new THREE.Vector3().crossVectors(middle,across).normalize();
    across.crossVectors(cross,middle).normalize();
    const inversePalm = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(middle,across,cross)).invert();
    for (const joint of fingers[side]) joint.rest=joint.bone.quaternion.clone();
    return [side, {upper, elbow, wrist, rotation, middle, palm, pinch, pocket, inversePalm,
      upperRest:upper.quaternion.clone(), elbowRest:elbow.quaternion.clone(), wristRest:wrist.quaternion.clone(),
      l0:p0.distanceTo(p1), l1:p1.distanceTo(p2)}];
  }));
  const worldWrist=new THREE.Vector3(), shoulder=new THREE.Vector3(), nextElbow=new THREE.Vector3();
  const currentElbow=new THREE.Vector3(), currentWrist=new THREE.Vector3();
  const desired=new THREE.Vector3(), present=new THREE.Vector3();
  const prop=new THREE.Vector3(), muzzleDirection=new THREE.Vector3();
  const parentQ=new THREE.Quaternion(), boneQ=new THREE.Quaternion(), delta=new THREE.Quaternion();
  const weaponQ=new THREE.Quaternion(), targetQ=new THREE.Quaternion(), relQ=new THREE.Quaternion();
  const gripPoint=new THREE.Vector3(), contactPoint=new THREE.Vector3(), idleWrist=new THREE.Vector3();
  const barrelAxis=new THREE.Vector3(), roll=new THREE.Quaternion();
  let leftContact;
  function handTurn(data,direction,angle,turn) {
    present.copy(data.middle).applyQuaternion(weaponQ);
    barrelAxis.copy(direction).applyQuaternion(weaponQ).normalize();
    delta.setFromUnitVectors(present,barrelAxis);
    turn.copy(weaponQ).multiply(data.rotation).premultiply(delta);
    if (angle) turn.premultiply(roll.setFromAxisAngle(barrelAxis,angle));
  }
  function align(joint, original, target) {
    delta.setFromUnitVectors(original.normalize(),target.normalize());
    joint.getWorldQuaternion(boneQ).premultiply(delta);
    joint.parent.getWorldQuaternion(parentQ).invert();
    joint.quaternion.copy(parentQ.multiply(boneQ));
    joint.updateMatrixWorld(true);
  }
  function fit(model, data, driver, side, profile, options) {
    const {upper,elbow,wrist,rotation,middle,l0,l1}=data;
    upper.quaternion.copy(data.upperRest);
    elbow.quaternion.copy(data.elbowRest);
    wrist.quaternion.copy(data.wristRest);
    const left = side === 'Left';
    const hidden = left && options.singleHand && options.progress < .015;
    driver.getWorldPosition(worldWrist);
    model.getWorldQuaternion(weaponQ);
    // Existing, per-weapon wrist paths place the hand at its reload prop. The small
    // forward bias keeps the thicker skinned glove against the grips.
    prop.set(left ? -.007 : .008,left ? -.012 : -.008,left ? .019 : .037).applyQuaternion(weaponQ);
    worldWrist.add(prop);
    if (hidden) worldWrist.set(-.30,-.70,-.18);

    driver.getWorldQuaternion(targetQ);
    relQ.copy(left?profile.leftRotation:profile.rightRotation).invert();
    targetQ.multiply(relQ).multiply(rotation);
    let open=0;
    if (left) leftContact = null;
    const pistolMagazine = options.mode==='pistol-magazine';
    const carry = left && (options.mode==='cassette' || options.mode==='drum' || pistolMagazine) && options.grasp>0;
    if (carry) {
      const cassette=options.mode==='cassette', p90=!!options.p90;
      // P90: the hand continues the forearm's line (straight wrist), back of the glove up.
      if (p90) desired.set(.55,.22,-.80).applyQuaternion(relQ.copy(weaponQ).invert());
      else desired.set(1,pistolMagazine?.45:cassette?-.24:.20,pistolMagazine?-.20:cassette?-.28:-.27);
      handTurn(data,desired,p90?-3.0:cassette?-.52:.30,relQ);
      targetQ.copy(weaponQ).multiply(rotation).slerp(relQ,options.grasp);
      options.reloadProp.getWorldPosition(gripPoint);
      const anchor=cassette?data.pinch:data.palm;
      contactPoint.copy(anchor).applyQuaternion(targetQ);
      if (options.supportAnchor) {
        options.supportAnchor.getWorldPosition(idleWrist);
        idleWrist.add(prop.set(-.025,-.052,.01).applyQuaternion(weaponQ));
      } else {
        idleWrist.copy(worldWrist);
      }
      worldWrist.copy(gripPoint).sub(contactPoint).lerp(idleWrist,1-options.grasp);
      const moveAround=Math.sin(Math.PI*options.grasp);
      worldWrist.add(prop.set(p90?-.05:cassette?-.23:-.10,p90?.04:cassette?.015:-.05,0).applyQuaternion(weaponQ).multiplyScalar(moveAround));
      if (p90) {
        const t=options.progress, ss=THREE.MathUtils.smoothstep;
        const hop=ss(t,.75,.79)*(1-ss(t,.80,.83));
        worldWrist.add(prop.set(0,.05*hop,.015*hop).applyQuaternion(weaponQ));
      }
      leftContact=anchor;
      open=cassette ? -.12*options.grasp : .10*options.grasp;
    } else if (left && options.mode==='sg' && options.progress>0) {
      const active=THREE.MathUtils.smoothstep(options.progress,.06,.22)*(1-THREE.MathUtils.smoothstep(options.progress,.83,.99));
      if (options.reloadProp?.visible) {
        options.reloadProp.getWorldPosition(gripPoint);
        handTurn(data,barrelAxis.set(.69,.17,-.70),.18,relQ);
        targetQ.copy(weaponQ).multiply(rotation).slerp(relQ,active);
        contactPoint.copy(data.pinch).applyQuaternion(targetQ);
        worldWrist.lerp(gripPoint.sub(contactPoint),.86*active);
        leftContact=data.pinch;
      } else {
        targetQ.slerp(relQ.copy(weaponQ).multiply(rotation),active);
      }
      open=.26*active;
    } else if (!left && options.singleHand) {
      handTurn(data,barrelAxis.set(-.15,.10,-1),.02,targetQ);
      options.rightGrip.getWorldPosition(gripPoint);
      gripPoint.add(prop.set(.021,.028,-.014).applyQuaternion(weaponQ));
      worldWrist.copy(gripPoint).sub(contactPoint.copy(data.pocket).applyQuaternion(targetQ));
      open=.10;
    } else if (left && !options.clipLeft && !options.authored && options.progress > .12 && options.progress < .88 && options.reloadProp) {
      options.reloadProp.getWorldPosition(prop);
      muzzleDirection.subVectors(prop,worldWrist);
      if (muzzleDirection.lengthSq()>.001) {
        present.copy(middle).applyQuaternion(weaponQ);
        delta.setFromUnitVectors(present,muzzleDirection.normalize());
        relQ.copy(targetQ).premultiply(delta);
        const blend=THREE.MathUtils.smoothstep(options.progress,.12,.23)*(1-THREE.MathUtils.smoothstep(options.progress,.72,.88));
        targetQ.slerp(relQ,.7*blend);
      }
    }

    for (const joint of fingers[side]) {
      const ease=options.mode==='sg' && (joint.digit==='Thumb'||joint.digit==='Index') ? open*.30 : open;
      joint.bone.quaternion.slerpQuaternions(joint.rest,joint.open,ease);
    }
    // Place the shoulder and elbow below the view before solving to the wrist.
    // A gun profile may swing the support forearm (leftElbow) and upper arm (leftShoulder) to keep the elbow off screen.
    const elbowDir=left?profile?.leftElbow:profile?.rightElbow, shoulderDir=left?profile?.leftShoulder:profile?.rightShoulder;
    if (elbowDir) nextElbow.fromArray(elbowDir); else nextElbow.set(left?-.30:.40,-.94,.61);
    if (left && options.p90 && options.grasp>0) {
      // Reaching over the P90 from the left: the forearm runs in from the side, not up the middle.
      nextElbow.normalize().lerp(desired.set(-.55,-.22,.80).normalize(),options.grasp);
    }
    nextElbow.setLength(l1).add(worldWrist);
    if (shoulderDir) shoulder.fromArray(shoulderDir); else shoulder.set(left?-.48:.44,-.70,.66);
    shoulder.setLength(l0).add(nextElbow);
    placeArm(data);
  }
  function placeArm({upper,elbow,wrist}) {
    upper.parent.worldToLocal(prop.copy(shoulder));
    upper.position.copy(prop);
    upper.updateMatrixWorld(true);
    elbow.getWorldPosition(currentElbow);
    align(upper,present.subVectors(currentElbow,shoulder),desired.subVectors(nextElbow,shoulder));
    elbow.getWorldPosition(currentElbow);
    wrist.getWorldPosition(currentWrist);
    align(elbow,present.subVectors(currentWrist,currentElbow),desired.subVectors(worldWrist,currentElbow));

    wrist.parent.getWorldQuaternion(parentQ).invert();
    wrist.quaternion.copy(parentQ.multiply(targetQ));
    wrist.updateMatrixWorld(true);
  }
  function fitClip(view, data, side, a, b, mix, noPlace) {
    const {upper,elbow,wrist,l0,l1} = data;
    upper.quaternion.copy(data.upperRest);
    elbow.quaternion.copy(data.elbowRest);
    wrist.quaternion.copy(data.wristRest);
    const lerp = THREE.MathUtils.lerp;
    const point = (target,offset) => view.localToWorld(target.set(
      lerp(a[offset],b[offset],mix),lerp(a[offset+1],b[offset+1],mix),lerp(a[offset+2],b[offset+2],mix)
    ));
    point(worldWrist,0);
    point(nextElbow,3);
    point(shoulder,6);
    desired.subVectors(shoulder,nextElbow).setLength(l0);
    nextElbow.sub(worldWrist).setLength(l1).add(worldWrist);
    shoulder.copy(nextElbow).add(desired);
    view.getWorldQuaternion(weaponQ);
    targetQ.fromArray(a,9).slerp(relQ.fromArray(b,9),mix);
    targetQ.premultiply(weaponQ).multiply(data.inversePalm).multiply(data.rotation);
    fingers[side].forEach((joint,index) => {
      const curl = lerp(a[13+Math.floor(index/3)],b[13+Math.floor(index/3)],mix);
      const openness = THREE.MathUtils.clamp(1-curl/1.1,0,1)*.75;
      joint.bone.quaternion.slerpQuaternions(joint.rest,joint.open,openness);
    });
    if (!noPlace) placeArm(data);
  }
  // Blend a keyframed left-arm sample (gun-space wrist, elbow, shoulder, palm quaternion and
  // finger curls) over the procedural support pose that fit() just placed.
  const savedWrist=new THREE.Vector3(), savedElbow=new THREE.Vector3(), savedShoulder=new THREE.Vector3();
  const savedTurn=new THREE.Quaternion(), savedFingers=fingers.Left.map(()=>new THREE.Quaternion());
  function blendClip(view,data,h,w,first) {
    if (w<=0) return;
    savedWrist.copy(worldWrist); savedElbow.copy(nextElbow); savedShoulder.copy(shoulder); savedTurn.copy(targetQ);
    fingers.Left.forEach((joint,i)=>savedFingers[i].copy(joint.bone.quaternion));
    fitClip(view,data,'Left',h,h,0,true);
    // fitClip set the clip's absolute palm orientation (palm basis: middle finger, index->pinky).
    // Finger curl: the clip runs from ~2.6 rad (closed on the grip) to ~0.6 (open over the magazine).
    fingers.Left.forEach((joint,i)=>{
      const digit=Math.floor(i/3), curl=h[13+digit];
      const open=digit===0 ? THREE.MathUtils.clamp((1.06-curl)/.6,0,1) : THREE.MathUtils.clamp((2.6-curl)/2,0,1);
      joint.bone.quaternion.slerpQuaternions(joint.rest,joint.open,open*.5);
    });
    worldWrist.lerpVectors(savedWrist,worldWrist,w);
    nextElbow.lerpVectors(savedElbow,nextElbow,w);
    shoulder.lerpVectors(savedShoulder,shoulder,w);
    // slerp from the saved pose toward the clip (not slerpQuaternions, which would alias its target).
    targetQ.copy(relQ.copy(savedTurn).slerp(targetQ,w));
    fingers.Left.forEach((joint,i)=>joint.bone.quaternion.copy(relQ.copy(savedFingers[i]).slerp(joint.bone.quaternion,w)));

    const {upper,elbow,wrist}=data;
    upper.quaternion.copy(data.upperRest); elbow.quaternion.copy(data.elbowRest); wrist.quaternion.copy(data.wristRest);
    leftContact=null;
    placeArm(data);
  }
  // ---- Authored M4 reloads (Reload / Reload_Empty in the glove file) carried onto another rifle ----
  // The clips animate this same rig plus the pack's M4 (Main_j, Mag1_j). Each frame we pose the rig with the
  // clip, read the left arm, fingers, magazine and gun relative to the pack's M4, map that onto our gun by its
  // length and magazine-well position, then put the rig back on Idle for the usual fit.
  const authoredClips = Object.fromEntries(authored.animations.filter(c => /^Reload/.test(c.name)).map(c => [c.name, mixer.clipAction(c)]));
  const packGun = armScene.getObjectByName('Main_j'), packMag = armScene.getObjectByName('Mag1_j');
  const packCam = armScene.getObjectByName('FPS_Camera');
  let packCal = null;
  function packPoints(name, inv) {
    const out = [], v = new THREE.Vector3(), mesh = armScene.getObjectByName(name);
    mesh.traverse(o => {
      if (!o.isMesh) return;
      const pos = o.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += 3) out.push(v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv).clone());
    });
    return out;
  }
  function calibrate(ourAnchor, ourLength, ourPts, shift = {}) {
    armScene.updateMatrixWorld(true);
    const inv = packGun.matrixWorld.clone().invert();
    const gunPts = packPoints('Main', inv), magPts = packPoints('Mag1', inv);
    const box = new THREE.Box3().setFromPoints(gunPts), magBox = new THREE.Box3().setFromPoints(magPts);
    const size = box.getSize(new THREE.Vector3()), centre = box.getCenter(new THREE.Vector3()), magC = magBox.getCenter(new THREE.Vector3());
    const axis = size.x > size.y && size.x > size.z ? 'x' : size.y > size.z ? 'y' : 'z';
    const fwd = new THREE.Vector3(); fwd[axis] = 1;
    // the muzzle is the end further from the magazine well
    if (Math.abs(box.max[axis] - magC[axis]) < Math.abs(box.min[axis] - magC[axis])) fwd[axis] = -1;
    const down = magC.clone().sub(centre); down[axis] = 0; down.normalize();
    const upL = down.clone().negate(), back = fwd.clone().negate(), right = new THREE.Vector3().crossVectors(upL, back);
    const basis = new THREE.Matrix4().makeBasis(right, upL, back);
    const A = new THREE.Quaternion().setFromRotationMatrix(basis).invert();       // pack gun-local -> our gun-local
    const top = magPts.reduce((best, p) => p.clone().sub(magC).dot(upL) > best.clone().sub(magC).dot(upL) ? p : best, magPts[0]);
    const magTop = magC.clone().add(upL.clone().multiplyScalar(top.clone().sub(magC).dot(upL)));
    packCal = {A, Am: new THREE.Matrix4().makeRotationFromQuaternion(A), magTop, S: ourLength / size[axis], anchor: ourAnchor.clone(),
      gunPts, fwd, upL, right, ourPts,
      // guns other than the M4: the right hand moved onto our grip, the support palm slid along to our handguard
      shiftR: new THREE.Vector3().fromArray(shift.right || [0, 0, 0]), supportZ: shift.supportZ ?? null, handguard: shift.handguard || null, handguardProfile: shift.handguardProfile || null, shiftL: new THREE.Vector3(),
      first: {}};   // each gun keeps its own calibration and first-frame reads (useCalibration switches)
    return packCal;
  }
  // Bore axis from a slice at the muzzle (centred on the bore); handguard radius as a high percentile of the
  // distances from that axis near the palm, so swivels and sights don't skew it.
  function boreAndRadius(points, axisOf, uOf, vOf, muzzleAlong, palmAlong, half) {
    let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
    for (const p of points) if (Math.abs(axisOf(p)-muzzleAlong)<half) {
      const u=uOf(p), v=vOf(p); if(u<u0)u0=u; if(u>u1)u1=u; if(v<v0)v0=v; if(v>v1)v1=v;
    }
    const cu=(u0+u1)/2, cv=(v0+v1)/2, d=[];
    for (const p of points) if (Math.abs(axisOf(p)-palmAlong)<half) d.push(Math.hypot(uOf(p)-cu, vOf(p)-cv));
    d.sort((x,y)=>x-y);
    return {cu, cv, r: d.length ? d[Math.floor(d.length*.85)] : 0, n: d.length};
  }
  function supportFixFor(first) {
    const c = packCal; if (!c.ourPts?.length) return null;
    const along = p=>p.dot(c.fwd);
    let tipT=-Infinity; for (const p of c.gunPts) tipT=Math.max(tipT, along(p));
    const theirs = boreAndRadius(c.gunPts, along, p=>p.dot(c.right), p=>p.dot(c.upL), tipT-1, along(first.palmPack), 1.5);
    const palmOurs = first.palmPack.clone().sub(c.magTop).applyQuaternion(c.A).multiplyScalar(c.S).add(c.anchor);
    let tipO=Infinity; for (const p of c.ourPts) tipO=Math.min(tipO, p.z);
    const ours = boreAndRadius(c.ourPts, p=>p.z, p=>p.x, p=>p.y, tipO+c.S, palmOurs.z, 1.5*c.S);
    if (!theirs.r || !ours.r) return null;
    const k = ours.r / theirs.r;
    const du = first.palmPack.dot(c.right) - theirs.cu, dv = first.palmPack.dot(c.upL) - theirs.cv;
    const want = new THREE.Vector3(ours.cu + du*k, ours.cv + dv*k, palmOurs.z);
    return {fix: want.sub(palmOurs), ratio: k / c.S, centre: new THREE.Vector3(ours.cu, ours.cv, palmOurs.z), radius: ours.r,
      theirR: theirs.r, theirPalmR: Math.hypot(du, dv)};
  }
  const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3();
  function readPack(name) {
    const inv = _m.copy(packGun.matrixWorld).invert();
    const local = p => p.applyMatrix4(inv);
    const ours = p => local(p).sub(packCal.magTop).applyQuaternion(packCal.A).multiplyScalar(packCal.S).add(packCal.anchor);
    const camInv = _m2.copy(packCam.matrixWorld).invert();
    const gunCam = new THREE.Matrix4().multiplyMatrices(camInv, packGun.matrixWorld);
    const magLocal = new THREE.Matrix4().multiplyMatrices(inv, packMag.matrixWorld);
    const gunQinv = packGun.getWorldQuaternion(new THREE.Quaternion()).invert();
    const handQ = gunQinv.clone().multiply(profiles.Left.wrist.getWorldQuaternion(_q));
    const right = {
      wrist: ours(profiles.Right.wrist.getWorldPosition(new THREE.Vector3())),
      elbow: ours(profiles.Right.elbow.getWorldPosition(new THREE.Vector3())),
      shoulder: ours(profiles.Right.upper.getWorldPosition(new THREE.Vector3())),
      handQ: packCal.A.clone().multiply(gunQinv.clone().multiply(profiles.Right.wrist.getWorldQuaternion(_q))),
      fingers: fingers.Right.map(j => j.bone.quaternion.clone())
    };
    const handLocal = new THREE.Matrix4().multiplyMatrices(inv, profiles.Left.wrist.matrixWorld);
    const fingersPos = armScene.getObjectByName('LeftHandMiddle1').getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);
    const palmPack = profiles.Left.wrist.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv).lerp(fingersPos, .5);
    const magPos = new THREE.Vector3().setFromMatrixPosition(magLocal);
    return {
      handLocal, handMag: fingersPos.distanceTo(magPos), magPos, right, palmPack,
      wrist: ours(profiles.Left.wrist.getWorldPosition(new THREE.Vector3())),
      elbow: ours(profiles.Left.elbow.getWorldPosition(new THREE.Vector3())),
      shoulder: ours(profiles.Left.upper.getWorldPosition(new THREE.Vector3())),
      handQ: packCal.A.clone().multiply(handQ),
      fingers: fingers.Left.map(j => j.bone.quaternion.clone()),
      gunCam, magLocal
    };
  }
  function sampleReload(name, t) {
    const action = authoredClips[name];
    if (!action || !packCal) return null;
    const poseAt = u => { mixer.stopAllAction(); action.reset().play(); action.time = u * action.getClip().duration; mixer.update(0); armScene.updateMatrixWorld(true); return readPack(name); };
    if (!packCal.first[name]) {
      const first = poseAt(0);
      // The pack only pulls its magazine a few centimetres (its camera can't see below the gun). Find the grab
      // (last moment before the magazine starts to move) and carry the magazine in the hand from there.
      let grab = null;
      for (let u = .01; u < .99; u += .01) {
        const p = poseAt(u);
        if (p.magPos.distanceTo(first.magPos) > .004) break;
        grab = p;
      }
      first.magInHand = grab ? grab.handLocal.clone().invert().multiply(grab.magLocal) : null;
      first.holdDist = grab ? grab.handMag : 0;
      first.support = supportFixFor(first);
      if (!packCal.hg && packCal.ourPts?.length) {
        // our handguard where the support palm lands: bore axis from the muzzle, radius as a high percentile
        const palmOurs = first.palmPack.clone().sub(packCal.magTop).applyQuaternion(packCal.A).multiplyScalar(packCal.S).add(packCal.anchor);
        if (packCal.supportZ !== null) { packCal.shiftL.set(0, 0, packCal.supportZ - palmOurs.z); palmOurs.z = packCal.supportZ; }
        let tipO=Infinity; for (const p of packCal.ourPts) tipO=Math.min(tipO, p.z);
        // a gun can give its handguard outright (centre and radius where the palm goes): the measured one assumes a
        // round handguard on the bore, which an MP5's (barrel low in a tall front end, sight hood at the muzzle) is not
        const hg = packCal.handguard ? {cu: packCal.handguard[0], cv: packCal.handguard[1], r: packCal.handguard[2]}
          : boreAndRadius(packCal.ourPts, p=>p.z, p=>p.x, p=>p.y, tipO+packCal.S, palmOurs.z, 1.5*packCal.S);
        packCal.hg = {cu: hg.cu, cv: hg.cv, r: hg.r, z: palmOurs.z, poly: packCal.handguardProfile};
      }
      packCal.first[name] = first;
    }
    mixer.stopAllAction(); action.reset().play();
    action.time = Math.min(.999, Math.max(0, t)) * action.getClip().duration;
    mixer.update(0); armScene.updateMatrixWorld(true);
    const now = readPack(name), first = packCal.first[name];
    // gun sway since the clip's first frame, in camera (= view) axes, about the magazine-well top
    const d = new THREE.Matrix4().multiplyMatrices(now.gunCam, first.gunCam.clone().invert());
    const gunQ = new THREE.Quaternion().setFromRotationMatrix(d);
    const topNow = packCal.magTop.clone().applyMatrix4(now.gunCam), topFirst = packCal.magTop.clone().applyMatrix4(first.gunCam);
    const gunP = topNow.sub(topFirst).multiplyScalar(packCal.S);
    // magazine: on its track while seated or in reach; carried in the hand while the hand is away
    let magLocal = now.magLocal;
    const pulled = now.magPos.distanceTo(first.magPos) > .003;
    if (first.magInHand && pulled) {
      const carry = THREE.MathUtils.smoothstep(now.handMag, first.holdDist + .015, first.holdDist + .06);
      if (carry > 0) {
        const held = new THREE.Matrix4().multiplyMatrices(now.handLocal, first.magInHand);
        const a = new THREE.Vector3(), b = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), sc = new THREE.Vector3();
        now.magLocal.decompose(a, qa, sc); held.decompose(b, qb, sc);
        magLocal = new THREE.Matrix4().compose(a.lerp(b, carry), qa.slerp(qb, carry), sc);
      }
    }
    // magazine since the first frame, in our gun axes, about its top
    const dm = new THREE.Matrix4().multiplyMatrices(magLocal, first.magLocal.clone().invert());
    const magQ = packCal.A.clone().multiply(new THREE.Quaternion().setFromRotationMatrix(dm)).multiply(packCal.A.clone().invert());
    const magP = packCal.magTop.clone().applyMatrix4(dm).sub(packCal.magTop).applyQuaternion(packCal.A).multiplyScalar(packCal.S);
    mixer.stopAllAction(); idleAction.reset().play(); mixer.update(0); armScene.updateMatrixWorld(true);
    return {gunQ, gunP, magQ, magP, wrist: now.wrist, elbow: now.elbow, shoulder: now.shoulder, handQ: now.handQ, fingers: now.fingers, right: now.right,
      support: first.support};
  }
  // Left arm from an authored sample, blended over the procedural support pose by w.
  const savedWristA=new THREE.Vector3(), savedElbowA=new THREE.Vector3(), savedShoulderA=new THREE.Vector3(), savedTurnA=new THREE.Quaternion();
  const savedFingersA=fingers.Left.map(()=>new THREE.Quaternion());
  function blendAuthored(view,data,sample,w,offset,ow,side='Left',pull=null,pullW=0) {
    if (w<=0) return;
    savedWristA.copy(worldWrist); savedElbowA.copy(nextElbow); savedShoulderA.copy(shoulder); savedTurnA.copy(targetQ);
    fingers[side].forEach((joint,i)=>savedFingersA[i].copy(joint.bone.quaternion));
    const {upper,elbow,wrist,l0,l1}=data;
    upper.quaternion.copy(data.upperRest); elbow.quaternion.copy(data.elbowRest); wrist.quaternion.copy(data.wristRest);
    view.localToWorld(worldWrist.copy(sample.wrist).add(prop.fromArray(offset||[0,0,0]).multiplyScalar(ow||0)));
    view.localToWorld(nextElbow.copy(sample.elbow).add(prop.fromArray(offset||[0,0,0]).multiplyScalar(ow||0)));
    view.localToWorld(shoulder.copy(sample.shoulder));
    desired.subVectors(shoulder,nextElbow).setLength(l0);
    nextElbow.sub(worldWrist).normalize();
    // angle the forearm toward the camera (view = world here) so its far end leaves the frame
    if (pull && pullW>0) nextElbow.lerp(present.fromArray(pull.dir).normalize(), pull.w*pullW).normalize();
    nextElbow.multiplyScalar(l1).add(worldWrist);
    shoulder.copy(nextElbow).add(desired);
    view.getWorldQuaternion(targetQ).multiply(sample.handQ);
    worldWrist.lerpVectors(savedWristA,worldWrist,w);
    nextElbow.lerpVectors(savedElbowA,nextElbow,w);
    shoulder.lerpVectors(savedShoulderA,shoulder,w);
    targetQ.copy(relQ.copy(savedTurnA).slerp(targetQ,w));
    fingers[side].forEach((joint,i)=>joint.bone.quaternion.copy(relQ.copy(savedFingersA[i]).slerp(sample.fingers[i],w)));
    if (side==='Left') leftContact=null;
    placeArm(data);
  }
  // Fit the resting support hand to our handguard: palm against its underside, then each finger curled from open
  // toward the pack's grip until it touches the handguard's side (never inside it).
  const _a=new THREE.Vector3(), _b=new THREE.Vector3(), _c=new THREE.Vector3(), viewInv=new THREE.Matrix4();
  let thumbDbg=null;
  function radial(view, obj) {
    obj.getWorldPosition(_a).applyMatrix4(viewInv);
    return Math.hypot(_a.x-packCal.hg.cu, _a.y-packCal.hg.cv);
  }
  // Distance from a point (gun x, y) out to the handguard's surface, negative inside: the gun's own outline when it
  // gives one (convex, counter-clockwise), else the circle. closest() also returns the outward direction there.
  function closest(x, y) {
    const hg=packCal.hg, P=hg.poly;
    if (!P) { const d=Math.hypot(x-hg.cu,y-hg.cv)||1, nx=(x-hg.cu)/d, ny=(y-hg.cv)/d; return {gap:d-hg.r, cx:hg.cu+nx*hg.r, cy:hg.cv+ny*hg.r, nx, ny}; }
    let best=Infinity, cx=0, cy=0, ex=0, ey=0, inside=true;
    for (let i=0;i<P.length;i++) {
      const [ax,ay]=P[i], [bx,by]=P[(i+1)%P.length], dx=bx-ax, dy=by-ay;
      if (dx*(y-ay)-dy*(x-ax) < 0) inside=false;
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1))), px=ax+t*dx, py=ay+t*dy, d=Math.hypot(x-px,y-py);
      if (d<best) { best=d; cx=px; cy=py; const l=Math.hypot(dx,dy)||1; ex=dy/l; ey=-dx/l; }
    }
    let nx=ex, ny=ey;
    if (!inside && best>1e-6) { nx=(x-cx)/best; ny=(y-cy)/best; }
    return {gap: inside ? -best : best, cx, cy, nx, ny};
  }
  function gapOf(view, obj) { obj.getWorldPosition(_a).applyMatrix4(viewInv); return closest(_a.x, _a.y).gap; }
  function fitSupportGrip(view,data,sample,opts,rest) {
    const hg=packCal.hg; viewInv.copy(view.matrixWorld).invert();
    // roll the hand about the forearm so its back turns toward the player (sign picked by measuring, then the
    // push-out and finger fitting below keep it off the handguard)
    if (opts.wristRoll) {
      const hand=data.wrist, fore=hand.parent, ax=new THREE.Vector3(), hp=new THREE.Vector3(), pq=new THREE.Quaternion(), q=new THREE.Quaternion();
      const i1=armScene.getObjectByName('LeftHandIndex1'), p1=armScene.getObjectByName('LeftHandPinky1'), m1=armScene.getObjectByName('LeftHandMiddle1');
      const saved=hand.quaternion.clone();
      const roll=a=>{ hand.quaternion.copy(saved); fore.getWorldPosition(_a); hand.getWorldPosition(hp); ax.copy(hp).sub(_a).normalize();
        q.setFromAxisAngle(ax,a); hand.parent.getWorldQuaternion(pq); hand.quaternion.premultiply(pq.clone().invert().multiply(q).multiply(pq)); hand.updateMatrixWorld(true); };
      const facing=()=>{ const a=i1.getWorldPosition(new THREE.Vector3()), b=p1.getWorldPosition(new THREE.Vector3()), m=m1.getWorldPosition(new THREE.Vector3());
        hand.getWorldPosition(hp); const n=a.sub(b).cross(m.clone().sub(hp)).normalize();
        // orient n away from the handguard (the back of the hand), then score how much it faces the camera
        const ml=m.clone().applyMatrix4(viewInv), out=view.localToWorld(new THREE.Vector3(ml.x-hg.cu, ml.y-hg.cv, ml.z)).sub(view.localToWorld(new THREE.Vector3(0,0,ml.z))).normalize();
        if (n.dot(out)<0) n.negate(); const cam=view.localToWorld(new THREE.Vector3()).sub(m).normalize(); return n.dot(cam); };
      const ang=THREE.MathUtils.degToRad(opts.wristRoll)*rest;
      roll(ang); const fp=facing(); roll(-ang); const fn=facing();
      roll(fp>=fn?ang:-ang);
    }
    // palm: push the hand out along the handguard's radius until the closest knuckle (or the wrist) sits
    // \`pad\` off the surface - knuckles against the handguard, never through it
    const palmBones=['LeftHandIndex1','LeftHandMiddle1','LeftHandRing1','LeftHandPinky1'].map(n=>armScene.getObjectByName(n)).concat([data.wrist]);
    for (let pass=0; pass<3; pass++) {
      viewInv.copy(view.matrixWorld).invert();
      let minGap=Infinity; for (const b of palmBones) minGap=Math.min(minGap, gapOf(view,b));
      const need=(opts.pad-minGap)*rest;
      if (Math.abs(need)<.0005) break;
      armScene.getObjectByName('LeftHandMiddle1').getWorldPosition(_a).applyMatrix4(viewInv);
      const du=_a.x-hg.cu, dv=_a.y-hg.cv, d=Math.hypot(du,dv)||1;
      const shift=_c.set(du/d*need, dv/d*need, 0);
      const w0=view.localToWorld(new THREE.Vector3(0,0,0)), w1=view.localToWorld(shift.clone()).sub(w0);
      worldWrist.add(w1); nextElbow.add(w1); shoulder.add(w1);
      data.upper.quaternion.copy(data.upperRest); data.elbow.quaternion.copy(data.elbowRest); data.wrist.quaternion.copy(data.wristRest);
      placeArm(data);
    }
    // fingers: binary-search the most curl that keeps every joint of the finger outside the surface
    const bySet={};
    fingers.Left.forEach((j,i)=>{ (bySet[j.digit]=bySet[j.digit]||[]).push({j,i}); });
    for (const digit of ['Index','Middle','Ring','Pinky','Thumb']) {
      const set=bySet[digit], tip=armScene.getObjectByName('LeftHand'+digit+'4');
      const apply=t=>{ for (const {j,i} of set) j.bone.quaternion.slerpQuaternions(j.open,sample.fingers[i],t); set[0].j.bone.updateMatrixWorld(true); };
      const ok=()=>[...set.slice(1).map(x=>x.j.bone), tip].filter(Boolean).every(b=>gapOf(view,b)>=opts.margin);
      apply(1);
      if (ok()) {
        if (digit!=='Thumb') continue;
        // the thumb sits off the 727's thicker handguard in the pack's pose: curl it on past that pose (same bend,
        // further) until its tip comes down onto the surface
        const deltas=set.map(({j,i})=>{ const d=j.open.clone().invert().multiply(sample.fingers[i]); const ax=new THREE.Vector3(d.x,d.y,d.z);
          const ang=2*Math.acos(Math.min(1,Math.abs(d.w))); if (ax.lengthSq()<1e-12) ax.set(1,0,0); ax.normalize(); if (d.w<0) ax.negate(); return {ax,ang}; });
        const curl=t=>{ set.forEach(({j},n)=>{ j.bone.quaternion.copy(j.open).multiply(_q.setFromAxisAngle(deltas[n].ax, deltas[n].ang*t)); }); set[0].j.bone.updateMatrixWorld(true); };
        // steer the thumb (CCD over its three joints) so its tip lands on the nearest point of the handguard surface
        const tipGap=()=>Math.min(...[...set.slice(1).map(x=>x.j.bone), tip].filter(Boolean).map(b=>gapOf(view,b)));
        const joints=set.map(x=>x.j.bone).reverse(), saved=set.map(x=>x.j.bone.quaternion.clone());
        const tw=new THREE.Vector3(), jw=new THREE.Vector3(), gw=new THREE.Vector3(), q1=new THREE.Quaternion(), pq=new THREE.Quaternion();
        for (let it=0; it<6; it++) for (const jb of joints) {
          viewInv.copy(view.matrixWorld).invert();
          tip.getWorldPosition(tw); const tl=tw.clone().applyMatrix4(viewInv);
          const c=closest(tl.x, tl.y), off=opts.thumbOff ?? opts.margin+.002;
          gw.set(c.cx+c.nx*off, c.cy+c.ny*off, tl.z); view.localToWorld(gw);
          jb.getWorldPosition(jw);
          const from=tw.clone().sub(jw).normalize(), to=gw.clone().sub(jw).normalize();
          q1.setFromUnitVectors(from,to);
          const ang=2*Math.acos(Math.min(1,Math.abs(q1.w))), cap=.35;
          if (ang>cap) q1.slerp(_q.identity(), 1-cap/ang);
          jb.parent.getWorldQuaternion(pq);
          jb.quaternion.premultiply(pq.clone().invert().multiply(q1).multiply(pq));
          jb.updateMatrixWorld(true);
        }
        if (tipGap()<Math.min(opts.margin, (opts.thumbOff ?? opts.margin)*.5)) set.forEach(({j},n)=>{ j.bone.quaternion.copy(saved[n]); });   // never through the handguard
        else set.forEach(({j},n)=>{ j.bone.quaternion.slerpQuaternions(saved[n], j.bone.quaternion.clone(), rest); });
        set[0].j.bone.updateMatrixWorld(true);
        thumbDbg={path:'ccd', gap: +tipGap().toFixed(4)}; globalThis.SZ_THUMB=thumbDbg;
        continue;
      }
      let lo=0, hi=1;
      for (let n=0;n<7;n++){ const m=(lo+hi)/2; apply(m); if (ok()) lo=m; else hi=m; }
      apply(lo*rest+(1-rest));
      if (digit==='Thumb') { const g=Math.min(...[...set.slice(1).map(x=>x.j.bone), tip].filter(Boolean).map(b=>gapOf(view,b))); thumbDbg={path:'search', curl:+lo.toFixed(2), gap:+g.toFixed(4)}; globalThis.SZ_THUMB=thumbDbg; }
    }
  }
  return {
    root: armScene,   // the rig's skeleton, for hand-life.js
    calibrateAuthored: calibrate,
    useCalibration: cal => { packCal = cal; },
    rigScale: () => packGun.getWorldScale(_v).x,
    sampleReload,
    // The pack's right hand on the M4 pistol grip (Idle, first frame), for holding other things the same way:
    // finger rotations, and the grip's centre and line in the palm frame (origin wrist; axes middle finger,
    // index->pinky across, normal), in palm widths (index knuckle to little-finger knuckle).
    rightGrip() {
      mixer.stopAllAction(); idleAction.reset().play(); mixer.update(0); armScene.updateMatrixWorld(true);
      const g=n=>armScene.getObjectByName('RightHand'+n).getWorldPosition(new THREE.Vector3());
      const w=g(''), i1=g('Index1'), p1=g('Pinky1'), m1=g('Middle1');
      const mid=m1.clone().sub(w).normalize(), across=i1.clone().sub(p1);
      const width=across.length(); across.addScaledVector(mid,-across.dot(mid)).normalize();
      const cross=new THREE.Vector3().crossVectors(mid,across);
      const toPalm=v=>{ const d=v.clone().sub(w); return new THREE.Vector3(d.dot(mid),d.dot(across),d.dot(cross)).divideScalar(width); };
      // grip vertices: the gun mesh within a palm width of where the fingers close
      const wrap=['Index','Middle','Ring','Pinky'].flatMap(d=>[1,2,3].map(j=>g(d+j)));
      const centre0=wrap.reduce((a,b)=>a.add(b),new THREE.Vector3()).divideScalar(wrap.length);
      const main=armScene.getObjectByName('Main'); main.updateMatrixWorld(true);
      const pos=main.geometry.attributes.position, v=new THREE.Vector3(), pts=[];
      for (let i=0;i<pos.count;i++) { v.fromBufferAttribute(pos,i).applyMatrix4(main.matrixWorld); if (v.distanceTo(centre0)<.75*width) pts.push(v.clone()); }
      const c=pts.reduce((a,b)=>a.add(b),new THREE.Vector3()).divideScalar(Math.max(1,pts.length));
      // principal axis by power iteration on the covariance
      const C=[0,0,0,0,0,0,0,0,0];
      for (const p of pts) { const d=[p.x-c.x,p.y-c.y,p.z-c.z]; for (let r=0;r<3;r++) for (let k=0;k<3;k++) C[r*3+k]+=d[r]*d[k]; }
      let a=across.clone();
      for (let it=0;it<40;it++) { a=new THREE.Vector3(C[0]*a.x+C[1]*a.y+C[2]*a.z,C[3]*a.x+C[4]*a.y+C[5]*a.z,C[6]*a.x+C[7]*a.y+C[8]*a.z).normalize(); }
      if (a.dot(across)<0) a.negate();
      // front of the grip: toward the fingers' middle joints, square to the line
      const front=g('Middle2').sub(c); front.addScaledVector(a,-front.dot(a)).normalize();
      const out={
        count:pts.length, width,
        centre:toPalm(c), axis:new THREE.Vector3(a.dot(mid),a.dot(across),a.dot(cross)),
        front:new THREE.Vector3(front.dot(mid),front.dot(across),front.dot(cross)),
        fingers:fingers.Right.map(j=>j.bone.quaternion.clone()),
        open:fingers.Right.map(j=>j.open.clone()),
        joints:Object.fromEntries(['Thumb','Index','Middle','Ring','Pinky'].flatMap(d=>[1,2,3,4].map(j=>[d+j,toPalm(g(d+j)).toArray()])))
      };
      return out;
    },
    // Right fingers set to given local rotations (same order as rightGrip().fingers).
    setRightFingers(qs) { fingers.Right.forEach((j,i)=>j.bone.quaternion.copy(qs[i])); profiles.Right.wrist.updateMatrixWorld(true); },
    poseClip(view,a,b,mix) {
      leftContact = null;
      fitClip(view,profiles.Left,'Left',a[0],b[0],mix);
      fitClip(view,profiles.Right,'Right',a[1],b[1],mix);
    },
    setVisible: visible => { mount.visible=visible; },
    // Debug: how far support-hand points sit inside the handguard (positive = inside), in gun units.
    supportInside(view) {
      if (!packCal?.hg) return null;
      const inv=view.matrixWorld.clone().invert(), out={}, hg=packCal.hg;
      for (const n of ['LeftHand','LeftHandMiddle1','LeftHandIndex4','LeftHandMiddle4','LeftHandRing4','LeftHandPinky4','LeftHandThumb4','LeftHandMiddle2']) {
        const p=armScene.getObjectByName(n).getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);
        out[n.replace('LeftHand','')||'wrist']=+(Math.hypot(p.x-hg.cu,p.y-hg.cv)-hg.r).toFixed(4);   // gap to the surface
      }
      out.r=+hg.r.toFixed(4); out.thumb=thumbDbg;
      return out;
    },
    // Debug: the left palm basis (middle finger, palm normal) in a node's local frame.
    palm(view) {
      const g=n=>armScene.getObjectByName(n).getWorldPosition(new THREE.Vector3());
      const w=g('LeftHand'), mid=g('LeftHandMiddle1').sub(w).normalize();
      const across=g('LeftHandIndex1').sub(g('LeftHandPinky1'));
      const normal=new THREE.Vector3().crossVectors(mid,across).normalize();
      const q=view.getWorldQuaternion(new THREE.Quaternion()).invert();
      return {mid:mid.applyQuaternion(q).toArray().map(v=>+v.toFixed(2)),normal:normal.applyQuaternion(q).toArray().map(v=>+v.toFixed(2))};
    },
    pose(model,left,right,profile,options) {
      fit(model,profiles.Left,left,'Left',profile,options);
      if (options.authored) {
        // the clips start and end on the pack's idle grip, which is also used between reloads
        const t=options.clipT||0, ss=THREE.MathUtils.smoothstep;
        const rest=1-ss(t,.02,.12)*(1-ss(t,.88,.98));
        blendAuthored(options.clipView,profiles.Left,options.authored,1,packCal?.shiftL.toArray(),rest,'Left',profile?.elbowPull,rest);
        if (profile?.supportGrip && rest>0 && packCal?.hg) fitSupportGrip(options.clipView,profiles.Left,options.authored,profile.supportGrip,rest);
      } else if (options.clipLeft) {
        const t=options.clipT||0, ss=THREE.MathUtils.smoothstep;
        blendClip(options.clipView,profiles.Left,options.clipLeft,ss(t,0,.05)*(1-ss(t,.95,1)),options.clipFirst);
      }
      fit(model,profiles.Right,right,'Right',profile,options);
      if (options.authored?.right) blendAuthored(options.clipView,profiles.Right,options.authored.right,1,packCal?.shiftR.toArray(),1,'Right');
    },
    contact(camera) {
      const wrist=profiles.Left.wrist;
      wrist.getWorldPosition(prop);
      if (leftContact) prop.add(contactPoint.copy(leftContact).applyQuaternion(wrist.getWorldQuaternion(boneQ)));
      const depth=prop.z;
      prop.project(camera);
      return [prop.x,prop.y,depth];
    },
    elbows(camera) {
      return Object.fromEntries(Object.entries(profiles).map(([side,{elbow}])=>{
        elbow.getWorldPosition(prop);
        const depth=prop.z;
        prop.project(camera);
        return [side,[prop.x,prop.y,depth]];
      }));
    }
  };
}
