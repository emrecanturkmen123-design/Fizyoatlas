/** Development only: hands a posed figure to Blender (web/figur-render.py).
 * The pose, the camera and the scale are those of the capture tool, so a rendered figure lies exactly on the drawing: angles, hands and marks stay where they are. */
import {T,V3,extras,posed,skinPart,type V} from './olcum-cekim';

type Kind='skin'|'hand'|'hair'|'brow'|'lip'|'eye'|'iris'|'box';
export interface Piece {kind:Kind;name?:string;g:T.BufferGeometry;/** The wrist and the elbow of an examiner's arm; the sleeve fades out between them. */arm?:[V,V]}
const base64=(a:Float32Array|Uint32Array)=>{const b=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768));return btoa(s);};
/** Hair, eyes and lips of a figure whose head is in the picture. */
export const face=(place:(v:V)=>V):Piece[]=>[{kind:'hair',g:posed(extras.hair,place)},{kind:'brow',g:posed(extras.brow,place)},{kind:'lip',g:posed(extras.lip,place)},...extras.eyes.map(g=>({kind:'eye' as const,g:posed(g,place)})),...extras.iris.map(g=>({kind:'iris' as const,g:posed(g,place)}))];
/** `trousers`: signed distance into the trousers, from the resting place of a point. */
export function handOver(view:{right:V;up:V;scale:number;at:[number,number];box:number[];closed?:boolean;/** Circles round a joint where a layer runs on into the body under it. */open?:number[][];/** Closes the skin where it was cut off. */cap?:boolean},zero:V,pieces:Piece[],trousers:(rest:V)=>number){
 const v=V3(0,0,0);
 return {right:view.right.toArray(),up:view.up.toArray(),scale:view.scale,at:view.at,box:view.box,closed:view.closed,cap:view.cap,open:view.open?.map(([x,y,r])=>[view.at[0]+x,view.at[1]+y,r]),zero:zero.toArray(),/** The whole resting skin: tells its outer wall from the inner one. */whole:{rest:base64(new Float32Array(skinPart.getAttribute('position').array)),index:base64(new Uint32Array(skinPart.index!.array))},pieces:pieces.map(({kind,name,g,arm})=>{
  const p=g.getAttribute('position') as T.BufferAttribute,n=p.count,keep=g.getAttribute('keep') as T.BufferAttribute|undefined,rest=(g.getAttribute('rest')??p) as T.BufferAttribute,cloth=new Float32Array(kind==='skin'||kind==='hand'?n:0);
  for(let i=0;i<cloth.length;i++){v.fromBufferAttribute(rest,i);cloth[i]=kind==='hand'?v.y-.955:trousers(v);}
  return {kind,name,arm:arm?.map(q=>q.toArray()),position:base64(new Float32Array(p.array)),rest:base64(new Float32Array(rest.array)),index:base64(new Uint32Array(g.index!.array)),keep:keep?base64(new Float32Array(keep.array)):'',cloth:base64(cloth)};})};
}
