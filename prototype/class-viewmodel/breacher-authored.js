export function createAuthoredBreacher(THREE, {scene, source, gun, geometries, materials, skeletons}) {
  const rig=source.scene;
  const base=rig.getObjectByName('Base');
  const sourceCamera=rig.getObjectByName('Camera');
  const shell=rig.getObjectByName('Cylinder');
  const shellBone=rig.getObjectByName('Shell');
  const leftHand=rig.getObjectByName('hand_LL');
  const elbows=['lowerarm_LL','lowerarm_LR'].map(name=>rig.getObjectByName(name));
  const port=gun.getObjectByName('LoadPort');
  const sight=gun.getObjectByName('Sight');
  const frontSight=gun.getObjectByName('SightFront');
  const muzzle=gun.getObjectByName('Muzzle');
  if (![base,sourceCamera,shell,shellBone,leftHand,port,sight,frontSight,muzzle,...elbows].every(Boolean)) {
    throw new Error('Incomplete authored Breacher rig');
  }
  rig.traverse(object=>{
    if (object.geometry) geometries.add(object.geometry);
    if (object.material) for (const material of [].concat(object.material)) materials.add(material);
    if (object.isSkinnedMesh) {
      object.frustumCulled=false;
      skeletons.add(object.skeleton);
    }
  });
  const mixer=new THREE.AnimationMixer(rig);
  const actions=new Map(['Take','ReloadStart','Reload','ReloadEnd'].map(name=>{
    const clip=source.animations.find(item=>item.name===name);
    if (!clip) throw new Error('Missing authored Breacher clip '+name);
    const action=mixer.clipAction(clip).setLoop(THREE.LoopOnce,1);
    action.clampWhenFinished=true;
    return [name,action];
  }));
  const duration=name=>actions.get(name).getClip().duration;
  let active, activeTime;
  function sample(name,time) {
    const action=actions.get(name);
    const at=Math.max(0,Math.min(time,duration(name)-.00001));
    if (active===action && activeTime===at) return;
    if (active!==action) {
      active?.stop();
      action.reset().play();
      active=action;
    }
    activeTime=at;
    action.paused=true;
    action.time=at;
    mixer.update(0);
  }
  sample('Take',duration('Take'));
  rig.updateMatrixWorld(true);

  const framing=new THREE.Group();
  const origin=new THREE.Group();
  scene.add(framing);
  framing.add(origin);
  // Transform the authored camera coordinates into the game's viewmodel units.
  const scale=.025;
  origin.quaternion.copy(sourceCamera.getWorldQuaternion(new THREE.Quaternion()).invert());
  origin.position.copy(sourceCamera.getWorldPosition(new THREE.Vector3())).negate()
    .applyQuaternion(origin.quaternion).multiplyScalar(scale);
  origin.scale.setScalar(scale);
  origin.add(rig);

  // In the donor's Base joint, +X points down and +Y points right. The Breacher
  // uses +Y up. Match its loading port and fore-end to the authored shell path.
  const fit=new THREE.Group();
  // The Breacher's original grip is closer to its loading port. Lengthen the
  // rear of the receiver from that port so the grip sits in the authored hand.
  const rearStretch=1.73;
  const foreEnd=port.position.z;
  const gripHeight=-.045;
  const alignRear=z=>z<=foreEnd?z:foreEnd+(z-foreEnd)*rearStretch;
  for (const object of gun.getObjectByName('Breacher').children) {
    if (!object.isMesh) {
      object.position.z=alignRear(object.position.z);
      continue;
    }
    const position=object.geometry.getAttribute('position');
    const normal=object.geometry.getAttribute('normal');
    const unit=new THREE.Vector3();
    for(let i=0;i<position.count;i++) {
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
      if (z<=foreEnd) continue;
      const triggerGuard=Math.abs(x)<.014 && y<-.030 && z>-.034 && z<.126;
      const shorterGrip=y<gripHeight && (triggerGuard||z>.014);
      position.setY(i,shorterGrip?gripHeight+(y-gripHeight)*.68:y);
      position.setZ(i,triggerGuard?z+alignRear(.057)-.057:alignRear(z));
      if (normal) {
        unit.fromBufferAttribute(normal,i);
        if (!triggerGuard) unit.z/=rearStretch;
        if (shorterGrip) unit.y/=.68;
        unit.normalize();
        normal.setXYZ(i,unit.x,unit.y,unit.z);
      }
    }
    position.needsUpdate=true;
    if (normal) normal.needsUpdate=true;
    object.geometry.computeBoundingBox();
    object.geometry.computeBoundingSphere();
  }
  fit.rotation.z=Math.PI/2;
  fit.scale.set(2.60,2.55,2.14);
  fit.position.set(.088,.024,-.4953);
  base.add(fit);
  fit.add(gun);
  gun.getObjectByName('ShellRig').visible=false;

  const flashGeometry=new THREE.SphereGeometry(.034,8,5);
  const flashMaterial=new THREE.MeshBasicMaterial({color:0xffbf71,transparent:true,opacity:.85});
  geometries.add(flashGeometry);
  materials.add(flashMaterial);
  const flash=new THREE.Mesh(flashGeometry,flashMaterial);
  flash.scale.set(.75,.7,1.7);
  muzzle.add(flash);

  scene.updateMatrixWorld(true);
  const rear=sight.getWorldPosition(new THREE.Vector3());
  const barrelDirection=new THREE.Vector3(0,0,-1)
    .applyQuaternion(muzzle.getWorldQuaternion(new THREE.Quaternion()));
  const hipBarrelPitch=Math.atan2(barrelDirection.y,-barrelDirection.z);
  const aimTurn=gun.getWorldQuaternion(new THREE.Quaternion()).invert();
  const hipPosition=new THREE.Vector3(.041,-.062,.028);
  const aimPosition=new THREE.Vector3(0,0,-.22).sub(rear.clone().applyQuaternion(aimTurn));
  const neutral=new THREE.Quaternion();
  const motionTurn=new THREE.Quaternion();
  const motionEuler=new THREE.Euler();
  const point=new THREE.Vector3();
  const worldPoint=new THREE.Vector3();

  function locate(node,camera) {
    node.getWorldPosition(point);
    const depth=point.z;
    point.project(camera);
    return [point.x,point.y,depth];
  }

  function renderPose(pose,camera) {
    const t=pose.reloadProgress;
    const rounds=pose.reloadRounds;
    const reloading=t>0&&rounds>0;
    const motion=pose.motion;
    let name='Take', time=duration(name), round=0;
    if (reloading) {
      const start=duration('ReloadStart'), insert=duration('Reload'), end=duration('ReloadEnd');
      const elapsed=t*(start+insert*rounds+end);
      if (elapsed<start) {
        name='ReloadStart';
        time=elapsed;
      } else if (elapsed<start+insert*rounds) {
        name='Reload';
        round=1+Math.floor((elapsed-start)/insert);
        time=elapsed-start-(round-1)*insert;
      } else {
        name='ReloadEnd';
        time=elapsed-start-insert*rounds;
      }
    }
    sample(name,time);
    shell.visible=name==='Reload'&&time<duration('Reload')*.82;
    flash.visible=pose.flash;
    const ads=THREE.MathUtils.smoothstep(pose.ads,0,1);
    const reloadBlend=reloading
      ? THREE.MathUtils.smoothstep(t,0,.12)*(1-THREE.MathUtils.smoothstep(t,.88,1))
      : 0;
    const hipPoseWeight=(1-ads)*(1-motion.sprint)*(1-reloadBlend);
    const lift=reloading?Math.sin(t*Math.PI)*.050:0;
    const sprint=motion.sprint*(1-ads);
    // bob follows the same stride phase as the footsteps. Step impacts repeat
    // at twice the frequency of the left-right swing.
    const stride=sprint*motion.strideAmount*.65;
    const lateral=Math.sin(motion.stridePhase)*stride;
    const rise=Math.sin(motion.stridePhase*2+.4)*stride;
    framing.position.lerpVectors(hipPosition,aimPosition,ads);
    framing.position.x+=motion.bobX*(1-sprint)+sprint*.05+lateral*.022;
    framing.position.y+=-motion.bobY*(1-sprint)+lift+sprint*.024+rise*.012+hipPoseWeight*.04;
    framing.position.z+=motion.recoil*.25+rise*.009;
    motionEuler.set(motion.recoil*.75-sprint*.037+rise*.032-hipBarrelPitch*hipPoseWeight,
      -sprint*.125+lateral*.048,-sprint*.045-lateral*.065);
    framing.quaternion.slerpQuaternions(neutral,aimTurn,ads).premultiply(motionTurn.setFromEuler(motionEuler));
    framing.updateMatrixWorld(true);
    if (!pose.debug) return;
    return {
      weapon:'sg',action:name,round,reloadRounds:rounds,progress:t,propVisible:shell.visible,
      sprint,framing:framing.position.toArray(),stridePhase:motion.stridePhase,
      propPosition:shellBone.getWorldPosition(worldPoint).toArray(),
      propScreen:locate(shellBone,camera),hand:locate(leftHand,camera),
      port:locate(port,camera),sights:[locate(sight,camera),locate(frontSight,camera)],
      elbows:elbows.map(elbow=>locate(elbow,camera))
    };
  }

  framing.visible=false;
  return {framing,renderPose};
}
