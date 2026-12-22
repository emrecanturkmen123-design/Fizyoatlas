/** The see-through body around a selected structure, drawn into a layer of its own.
 *
 * Its front and back surfaces lie dozens deep on every pixel. Painted straight onto the canvas, each of them pays for
 * the full resolution and for edge smoothing, and turning the model stutters. While the picture moves they are painted
 * at one pixel per CSS pixel instead, and the finished layer is laid softly over the picture. Colour and lighting are the
 * same, and the selected structure stays on the canvas at full resolution. Once the model rests, sharp() paints it all
 * on the canvas.
 */
import * as T from 'three';

/** Colours leave the shader as they do on the canvas, so that the layers add up in the same way. */
export function ghostOutput(shader:{fragmentShader:string}){
 shader.fragmentShader='#ifndef TONE_MAPPING\n#include <tonemapping_pars_fragment>\n#endif\n'+shader.fragmentShader
  .replace('#include <tonemapping_fragment>','#ifdef TONE_MAPPING\n#include <tonemapping_fragment>\n#else\ngl_FragColor.rgb=ACESFilmicToneMapping(gl_FragColor.rgb);\n#endif')
  .replace('#include <colorspace_fragment>','#ifdef TONE_MAPPING\n#include <colorspace_fragment>\n#else\ngl_FragColor=sRGBTransferOETF(gl_FragColor);\n#endif');
}

/** Milliseconds without a change after which the resting picture is painted in full. */
export const SHARPEN_AFTER=200;
type Uniform={value:unknown};
/** render() tells whether the picture holds the light layer, and so waits for sharp(). */
export type GhostLayer={render(camera:T.Camera):boolean;sharp(camera:T.Camera):void;dispose():void};
/** `solids` are the full-colour twins of the ghosts; they hide what lies behind them, like every other opaque object. */
export function createGhostLayer(renderer:T.WebGLRenderer,scene:T.Scene,ghosts:T.Mesh[],solids:ReadonlySet<T.Object3D>,state:{partState:Uniform;selectionState:Uniform;stateWidth:Uniform;sheath:Uniform}):GhostLayer{
 const target=new T.WebGLRenderTarget(1,1,{samples:0,generateMipmaps:false}),size=new T.Vector2(),clear=new T.Color();
 const hidden=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide});
 const hiddenSolid=new T.ShaderMaterial({colorWrite:false,side:T.DoubleSide,uniforms:state,
  vertexShader:'attribute float partIndex;attribute vec4 tissue;uniform sampler2D partState,selectionState;uniform float stateWidth;varying float cover;void main(){vec2 at=vec2((partIndex+.5)/stateWidth,.5);vec4 part=texture2D(partState,at),chosen=texture2D(selectionState,at);cover=tissue.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position+part.xyz,1.);if(part.w<.5||max(chosen.r,chosen.b)<.5)gl_Position=vec4(0.,0.,2.,1.);}',
  fragmentShader:'uniform float sheath;varying float cover;void main(){if(sheath<.5&&cover>.5)discard;gl_FragColor=vec4(0.);}'});
 const texel=new T.Vector2();
 const paste=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,premultipliedAlpha:true,depthTest:false,depthWrite:false,toneMapped:false,uniforms:{layer:{value:target.texture},texel:{value:texel}},
  vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D layer;uniform vec2 texel;varying vec2 at;void main(){vec2 d=texel*.5;gl_FragColor=.25*(texture2D(layer,at+d)+texture2D(layer,at-d)+texture2D(layer,at+vec2(d.x,-d.y))+texture2D(layer,at+vec2(-d.x,d.y)));}'}));
 paste.frustumCulled=false;paste.renderOrder=5;paste.visible=false;scene.add(paste);
 return {
  render(camera){
   const shown=ghosts.filter(g=>g.visible);if(!shown.length){renderer.render(scene,camera);return false;}
   const own=new Set<T.Object3D>(ghosts);
   renderer.getSize(size);const ratio=Math.min(1,renderer.getPixelRatio());target.setSize(Math.max(1,Math.round(size.x*ratio)),Math.max(1,Math.round(size.y*ratio)));texel.set(1/target.width,1/target.height);
   // First the layer: opaque objects only cut out what they cover, other see-through ones wait for the canvas.
   const restore:(()=>void)[]=[];paste.visible=false;
   scene.traverseVisible(o=>{
    if(own.has(o)||!(o as T.Mesh).isMesh&&!(o as T.Points).isPoints&&!(o as T.Line).isLine&&!(o as T.Sprite).isSprite)return;
    const mesh=o as T.Mesh,material=mesh.material,see=(Array.isArray(material)?material:[material]).some(m=>m.transparent||!m.depthWrite);
    if(!mesh.isMesh||see){const layers=o.layers.mask;o.layers.mask=0;restore.push(()=>{o.layers.mask=layers;});}
    else{mesh.material=solids.has(o)?hiddenSolid:hidden;restore.push(()=>{mesh.material=material;});}
   });
   const background=scene.background,alpha=renderer.getClearAlpha();renderer.getClearColor(clear);
   scene.background=null;renderer.setClearColor(0,0);renderer.setRenderTarget(target);
   try{renderer.render(scene,camera);}finally{renderer.setRenderTarget(null);renderer.setClearColor(clear,alpha);scene.background=background;restore.forEach(f=>f());}
   shown.forEach(g=>{g.visible=false;});paste.visible=true;
   try{renderer.render(scene,camera);}finally{shown.forEach(g=>{g.visible=true;});paste.visible=false;}
   return true;
  },
  sharp(camera){renderer.render(scene,camera);},
  dispose(){target.dispose();hidden.dispose();hiddenSolid.dispose();paste.geometry.dispose();paste.material.dispose();scene.remove(paste);}
 };
}
