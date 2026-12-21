/** Rounds of neighbour averaging per body system. Simplification leaves small ridges along the fibre
 * folds of muscle and connective tissue; other surfaces only need the seams closed. */
export const smoothingRounds=system=>system==='muscular'||system==='connective'?2:0;

/** Vertex normals (Int16, 32767 = 1) that belong to the given triangles.
 *
 * The source meshes repeat vertices along folds, and simplification keeps those copies apart. Copies at
 * one position share an area-weighted normal here, so light runs across the seam instead of showing it
 * as a scratch. Vertices without any area keep their `fallback` normal. */
export function rebuildSurfaceNormals(positions,indices,fallback,rounds=0){
 const count=positions.length/3,first=new Map(),shared=new Uint32Array(count);
 for(let i=0;i<count;i++){const key=`${positions[i*3]},${positions[i*3+1]},${positions[i*3+2]}`,known=first.get(key);if(known===undefined)first.set(key,i);shared[i]=known??i;}
 let sums=new Float64Array(count*3);
 const add=(target,vertex,x,y,z)=>{const o=shared[vertex]*3;target[o]+=x;target[o+1]+=y;target[o+2]+=z;};
 for(let t=0;t<indices.length;t+=3){
  const a=indices[t]*3,b=indices[t+1]*3,c=indices[t+2]*3,ux=positions[b]-positions[a],uy=positions[b+1]-positions[a+1],uz=positions[b+2]-positions[a+2],vx=positions[c]-positions[a],vy=positions[c+1]-positions[a+1],vz=positions[c+2]-positions[a+2];
  for(let k=0;k<3;k++)add(sums,indices[t+k],uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx);
 }
 for(let round=0;round<rounds;round++){
  for(let o=0;o<sums.length;o+=3){const l=Math.hypot(sums[o],sums[o+1],sums[o+2])||1;sums[o]/=l;sums[o+1]/=l;sums[o+2]/=l;}
  const next=new Float64Array(count*3);
  for(let t=0;t<indices.length;t+=3){
   const a=shared[indices[t]]*3,b=shared[indices[t+1]]*3,c=shared[indices[t+2]]*3;
   for(let k=0;k<3;k++)add(next,indices[t+k],sums[a]+sums[b]+sums[c],sums[a+1]+sums[b+1]+sums[c+1],sums[a+2]+sums[b+2]+sums[c+2]);
  }
  sums=next;
 }
 const normals=new Int16Array(count*3);
 for(let i=0;i<count;i++){const o=shared[i]*3,l=Math.hypot(sums[o],sums[o+1],sums[o+2]);for(let d=0;d<3;d++)normals[i*3+d]=l>1e-20?Math.round(sums[o+d]/l*32767):fallback[i*3+d];}
 return normals;
}
