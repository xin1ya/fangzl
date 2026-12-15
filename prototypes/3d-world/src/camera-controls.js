// Shared by both greybox entries. Pitch is the VIEW angle: positive looks up.
// Three.js uses camera local -Z forward and local +X screen-right.
export const LOOK_LIMITS = Object.freeze({ minPitch: -Math.PI * 70 / 180, maxPitch: Math.PI * 75 / 180 });
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
function finite(...values) { if (!values.every(Number.isFinite)) throw new TypeError('Non-finite control input'); }
export function dragLook(yaw, pitch, deltaX, deltaY) {
  finite(yaw,pitch,deltaX,deltaY);
  const nextYaw=yaw-deltaX*.004;
  return {yaw:Math.atan2(Math.sin(nextYaw),Math.cos(nextYaw)),pitch:clamp(pitch-deltaY*.004,LOOK_LIMITS.minPitch,LOOK_LIMITS.maxPitch)};
}
export function lookDirection(yaw,pitch) {
  finite(yaw,pitch);const horizontal=Math.cos(pitch);
  return {x:Math.sin(yaw)*horizontal,y:Math.sin(pitch),z:Math.cos(yaw)*horizontal};
}
export function orbitOffset(yaw,pitch,distance=4.7) {
  finite(yaw,pitch,distance);if(distance<=0)throw new RangeError('Positive orbit distance required');
  // Orbit upward for a downward view. When looking above the horizon, keep the
  // boom at shoulder height rather than burying the camera beneath the ground.
  // View direction is independent from the follow anchor; do not lookAt(player).
  const angle=clamp(pitch,LOOK_LIMITS.minPitch,0),horizontal=Math.cos(angle)*distance;
  return {x:-Math.sin(yaw)*horizontal,y:-Math.sin(angle)*distance,z:-Math.cos(yaw)*horizontal};
}
export function groundMove(strafe,forward,yaw) {
  finite(strafe,forward,yaw);const scale=Math.max(1,Math.hypot(strafe,forward));
  strafe/=scale;forward/=scale;
  // Screen-right = forward cross world-up = (-cos(yaw), 0, sin(yaw)).
  return {x:Math.sin(yaw)*forward-Math.cos(yaw)*strafe,z:Math.cos(yaw)*forward+Math.sin(yaw)*strafe};
}
