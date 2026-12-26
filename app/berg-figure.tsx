import {useId} from 'react';
import {Arrow,Scene,markAt} from './atlas-figure';
import {BERG_ITEMS} from './berg-data';

/** The feet seen from above. */
const Feet=({name}:{name:string})=><g><rect className="berg-inset" x="228" y="70" width="120" height="84" rx="10"/><image href={`/measurements/egzersiz/${name}.webp`} x="200" y="51" width="176" height="122.5"/><text x="288" y="171" textAnchor="middle">Üstten ayaklar</text></g>;
function Face(){
 const id=useId().replace(/:/g,'');
 return <g><circle className="berg-inset" cx="272" cy="112" r="58"/><clipPath id={id}><circle cx="272" cy="112" r="57"/></clipPath><g clipPath={`url(#${id})`}><image href="/measurements/egzersiz/berg-face.webp" x="164" y="42" width="198" height="137.5"/></g></g>;
}
/** The slipper on the floor, under the hand. */
const Shoe=()=><g className="berg-shoe"><path d="M176 238 q-2 -12 8 -14 q9 0 13 5 q9 3 17 4 q5 2 4 5 z"/><path d="M175 237 H219 V240 H175 z"/></g>;
/** From the start to 25 cm further, at the scale of the body. */
function Reach(){
 const [x,y]=markAt('berg-reach','start'),[to]=markAt('berg-reach','tip'),step=(to-x)/5;
 return <><path className="study-baseline" d={`M${x} ${y-34} V${y+36}`}/><Arrow points={[[x,y-30],[to+3,y-30]]}/><path className="berg-ruler" d={`M${x} ${y+28} H${to} ${[0,1,2,3,4,5].map(i=>`M${(x+i*step).toFixed(1)} ${y+(i%5?24:20)} V${y+28}`).join(' ')}`}/></>;
}
const SCENES:Record<string,React.ReactNode>={
 'stand-up':<Arrow points={[[236,140],[236,76]]}/>,
 stand:null,
 sit:null,
 'sit-down':<Arrow points={[[236,76],[236,140]]}/>,
 transfer:<Arrow points={[[196,52],[232,40],[262,58],[272,88]]}/>,
 'eyes-closed':<Face/>,
 'feet-together':<Feet name="feet-together"/>,
 reach:<Reach/>,
 'pick-up':null,
 'look-behind':<Arrow points={[[136,60],[150,76],[180,82],[210,76],[224,60]]}/>,
 turn:<Arrow points={[[134,196],[120,208],[140,222],[180,228],[220,222],[240,208],[222,196]]}/>,
 step:null,
 tandem:<Feet name="feet-tandem"/>,
 'one-leg':null,
};
export const hasBergFigure=(id:string)=>id in SCENES;

export function BergFigure({id}:{id:string}){
 const item=BERG_ITEMS.find(x=>x.id===id)!;
 return <svg viewBox="0 0 360 250" role="img" aria-label={`${item.name}. ${item.task}`}>
  <Scene name={'berg-'+id} under={id==='pick-up'&&<Shoe/>}/>{SCENES[id]}
  {item.mark&&<text className="berg-mark" x="344" y="30" textAnchor="end">{item.mark}</text>}
 </svg>;
}
