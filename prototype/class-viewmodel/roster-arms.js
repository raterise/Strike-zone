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
  mixer.clipAction(idle).play();
  mixer.update(0);
  armScene.updateMatrixWorld(true);
  const sourceCamera = armScene.getObjectByName('FPS_Camera');
  const hand = armScene.getObjectByName('Hand_Mesh');
  const gloves = new Set();
  hand.traverse(object => { if (object.isSkinnedMesh) gloves.add(object); });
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
    } else if (left && !options.clipLeft && options.progress > .12 && options.progress < .88 && options.reloadProp) {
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
    const elbowDir=left&&profile?.leftElbow, shoulderDir=left&&profile?.leftShoulder;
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
  return {
    poseClip(view,a,b,mix) {
      leftContact = null;
      fitClip(view,profiles.Left,'Left',a[0],b[0],mix);
      fitClip(view,profiles.Right,'Right',a[1],b[1],mix);
    },
    setVisible: visible => { mount.visible=visible; },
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
      if (options.clipLeft) {
        const t=options.clipT||0, ss=THREE.MathUtils.smoothstep;
        blendClip(options.clipView,profiles.Left,options.clipLeft,ss(t,0,.05)*(1-ss(t,.95,1)),options.clipFirst);
      }
      fit(model,profiles.Right,right,'Right',profile,options);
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
