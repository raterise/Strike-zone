// Keep the rear aperture and front post on the camera's aim line.
export function createSightAlignment(THREE) {
  const rearPoint = new THREE.Vector3();
  const axis = new THREE.Vector3();
  const forward = new THREE.Vector3(0, 0, -1);
  const turn = new THREE.Quaternion();
  const neutral = new THREE.Quaternion();
  const shift = new THREE.Vector3();
  const correction = new THREE.Matrix4();

  return (frame, rear, front, ads, reload) => {
    const blend = THREE.MathUtils.smoothstep(ads, .64, .99) *
      (1 - THREE.MathUtils.smoothstep(reload, 0, .12) *
        (1 - THREE.MathUtils.smoothstep(reload, .88, 1)));
    if (!blend) return;
    rear.getWorldPosition(rearPoint);
    front.getWorldPosition(axis).sub(rearPoint).normalize();
    turn.setFromUnitVectors(axis, forward).slerp(neutral, 1 - blend);
    shift.copy(rearPoint).applyQuaternion(turn).negate();
    shift.addScaledVector(rearPoint, 1 - blend);
    shift.z += rearPoint.z * blend;
    correction.makeRotationFromQuaternion(turn).setPosition(shift);
    frame.applyMatrix4(correction);
    frame.updateMatrixWorld(true);
  };
}
