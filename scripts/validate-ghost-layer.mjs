import assert from 'node:assert/strict';import * as T from 'three';import {createGhostLayer,ghostOutput} from '../app/ghost-layer.ts';
// A renderer that only writes down what each picture holds.
const calls=[];let target=null,clear=[new T.Color('#f3e8e8'),1];
const renderer={getSize:v=>v.set(400,300),getPixelRatio:()=>2,getClearColor:c=>c.copy(clear[0]),getClearAlpha:()=>clear[1],setClearColor:(c,a=1)=>{clear=[new T.Color(c),a];},setRenderTarget:t=>{target=t;},
 render(scene){const drawn=[];scene.traverseVisible(o=>{if(o.isMesh&&o.layers.mask)drawn.push([o.name||'layer',o.material.colorWrite]);});calls.push({target,background:scene.background,alpha:clear[1],drawn});}};
const scene=new T.Scene(),background=scene.background=new T.Color('#fff'),add=(name,options)=>{const m=new T.Mesh(new T.PlaneGeometry(),new T.MeshStandardMaterial(options));m.name=name;scene.add(m);return m;};
const solid=add('solid',{}),rig=add('rig',{}),glass=add('glass',{transparent:true,depthWrite:false}),ghosts=[add('back',{transparent:true,depthWrite:false}),add('front',{transparent:true,depthWrite:false})],u=()=>({value:null}),materials=[solid,rig,glass,...ghosts].map(m=>m.material);
const layer=createGhostLayer(renderer,scene,ghosts,new Set([solid]),{partState:u(),selectionState:u(),stateWidth:u(),sheath:{value:1}}),names=c=>c.drawn.map(d=>d[0]);
// Moving: the ghosts go to a target of one pixel per CSS pixel, cut out by opaque objects only, and then as one sheet onto the canvas.
assert.equal(layer.render(new T.PerspectiveCamera()),true);assert.equal(calls.length,2);const [first,second]=calls;
assert.deepEqual([first.target.width,first.target.height,first.target.samples],[400,300,0]);assert.equal(first.background,null);assert.equal(first.alpha,0);
assert.deepEqual(first.drawn,[['solid',false],['rig',false],['back',true],['front',true]]);
assert.equal(second.target,null);assert.equal(second.background,background);assert.deepEqual(names(second),['solid','rig','glass','layer']);
// Everything is put back.
const intact=()=>{assert.deepEqual([solid,rig,glass,...ghosts].map(m=>m.material),materials);assert([solid,rig,glass,...ghosts].every(m=>m.visible&&m.layers.mask===1));assert.equal(scene.background,background);assert.equal(clear[1],1);assert.equal(clear[0].getHexString(),'f3e8e8');};intact();
// At rest one full picture, straight onto the canvas; without ghosts there is no layer at all.
layer.sharp(new T.PerspectiveCamera());assert.equal(calls.length,3);assert.equal(calls[2].target,null);assert.deepEqual(names(calls[2]),['solid','rig','glass','back','front']);
ghosts.forEach(g=>{g.visible=false;});assert.equal(layer.render(new T.PerspectiveCamera()),false);assert.equal(calls.length,4);assert.deepEqual(names(calls[3]),['solid','rig','glass']);ghosts.forEach(g=>{g.visible=true;});
// A picture that fails leaves the scene as it was.
const draw=renderer.render;renderer.render=()=>{throw new Error('lost');};assert.throws(()=>layer.render(new T.PerspectiveCamera()),/lost/);renderer.render=draw;assert.equal(target,null);intact();
// The colours of the layer are those of the canvas, and the shader still works there.
const shader={fragmentShader:T.ShaderLib.standard.fragmentShader};ghostOutput(shader);for(const part of ['ACESFilmicToneMapping(gl_FragColor.rgb)','sRGBTransferOETF(gl_FragColor)','#include <tonemapping_fragment>','#include <colorspace_fragment>'])assert.equal(shader.fragmentShader.split(part).length,2,part);
layer.dispose();assert(!scene.children.some(o=>!o.name));
console.log('PASS: see-through layer: one pixel per CSS pixel while moving, one full picture at rest, scene left as it was.');
