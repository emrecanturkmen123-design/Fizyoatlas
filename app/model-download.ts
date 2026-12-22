import {isPackedModel,unpackModel} from './model-pack';
// Only the packed files are published, so browsers without DecompressionStream unzip them in JavaScript.
async function gunzip(payload:ArrayBuffer):Promise<ArrayBuffer>{
 if(typeof DecompressionStream!=='undefined')return new Response(new Blob([payload]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const {gunzipSync}=await import('three/examples/jsm/libs/fflate.module.js');
 const bytes=gunzipSync(new Uint8Array(payload));return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength) as ArrayBuffer;
}
/** Unzips a published file, or returns it as it is when the browser already did. */
export async function gunzipModel(payload:ArrayBuffer){const s=new Uint8Array(payload,0,Math.min(2,payload.byteLength));return s[0]===0x1f&&s[1]===0x8b?gunzip(payload):payload;}
async function modelBuffer(response:Response,expectedBytes:number,compressed:boolean){
 if(!response.ok)return;
 const payload=await response.arrayBuffer(),unzipped=compressed?await gunzipModel(payload):payload;
 const buffer=isPackedModel(unzipped)?unpackModel(unzipped):unzipped;
 return buffer.byteLength===expectedBytes?buffer:undefined;
}
/** Static hosts may serve .gz as a compressed response or as a gzip file.
 * Fetch already decodes Content-Encoding; inspect the payload to avoid decoding twice.
 * Packed files are cached for a year, so a wrong answer (for example the HTML fallback while a
 * release is spreading) is fetched once more past the cache, which also replaces the stored copy.
 */
export async function decodeModelResponse(response:Response,expectedBytes:number,compressed:boolean):Promise<ArrayBuffer>{
 let buffer=await modelBuffer(response,expectedBytes,compressed).catch(e=>{if(e?.name==='AbortError')throw e;return undefined;});
 if(!buffer&&response.url)buffer=await modelBuffer(await fetch(response.url,{cache:'reload'}),expectedBytes,compressed);
 if(!buffer)throw new Error('An anatomy file was incomplete. Please reload the viewer.');
 return buffer;
}
