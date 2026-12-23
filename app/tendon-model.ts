import type {Atlas} from './anatomy';
/** Prefer a source body over its older footprint without breaking saved routes. */
export function tendonParts(atlas:Atlas,key:string,side:'left'|'right'){
 const candidates=atlas.parts.filter(p=>p.system==='connective'&&(p.midline?p.name.toLowerCase()===key:new RegExp(`\\b${side}\\b`,'i').test(p.name)&&(p.clinicalKey===key||p.name.toLowerCase()===`${side} ${key}`)));
 const bodies=candidates.filter(p=>p.modelRole==='body');
 return bodies.length?bodies:candidates;
}
/** The mesh a still view highlights. The quadriceps body is a straight-cut band that stops above the patella;
 * its source regions taper down onto the bone. The body stays in the moving knee, which is rigged to it. */
export function shownTendonParts(atlas:Atlas,key:string,side:'left'|'right'){
 const parts=tendonParts(atlas,key,side);if(key!=='quadriceps tendon')return parts;
 const regions=atlas.parts.filter(p=>p.system==='connective'&&p.modelRole!=='body'&&p.name.toLowerCase()===`${side} ${key}`);
 return regions.length?regions:parts;
}
