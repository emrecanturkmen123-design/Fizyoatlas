import type * as T from 'three';
/** All lights of the scene stand above the model, so the sole of the foot was almost black. When the camera looks up from below,
 * the light behind the model moves down beside the camera. Views from the front, side, back and above keep their light. */
export function underLight(light:T.DirectionalLight){
 const home=light.position.clone(),power=light.intensity,look=home.clone(),side=home.clone(),place=home.clone();
 return (_renderer:unknown,_scene:unknown,camera:T.Camera)=>{
  const up=camera.getWorldDirection(look).y,x=Math.min(1,Math.max(0,(up-.3)/.5)),t=x*x*(3-2*x);
  side.setFromMatrixColumn(camera.matrixWorld,0);place.copy(look).multiplyScalar(-3).addScaledVector(side,-2.4);
  light.position.copy(home).lerp(place,t);light.intensity=power+(3.4-power)*t;light.updateMatrixWorld();
 };
}
