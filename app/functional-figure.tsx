import {Arrow,Label,Lead,Scene} from './atlas-figure';

const Watch=({x,y,text}:{x:number;y:number;text:string})=><g><circle className="figure-watch" cx={x} cy={y} r="11"/><path className="figure-watch" d={`M${x} ${y-11} v-5 M${x-4} ${y-17} h8 M${x} ${y} V${y-6} M${x} ${y} l4 3`}/><text className="figure-label" x={x+18} y={y+4}>{text}</text></g>;
const Counter=({done}:{done:number})=><g>{[0,1,2,3,4].map(i=><circle key={i} className={i<done?'figure-count figure-counted':'figure-count'} cx={262+i*17} cy="70" r="5.5"/>)}<text className="figure-label" x="296" y="96" textAnchor="middle">{done===5?'5 tekrar bitti':'5 tekrar'}</text></g>;

/** Timed Up and Go and the five times sit-to-stand, one drawing for each stage. In the second the arms stay folded over the chest. */
export function FunctionalFigure({kind,index,label}:{kind:'tug'|'sts';index:number;label:string}){
 const scene=kind==='tug'?<>
   <Scene name={['tug-rise','tug-walk','tug-back','tug-sit'][index]} ghost={index===0||index===3?0:undefined} ghostName={index===0?'tug-sit':'tug-rise'}/>
   <Lead from={[290,210]} to={[284,234]}/><Label x={292} y={204} lines={['3 m işaret']} middle mark/>
   {index===0&&<><Arrow points={[[172,132],[172,74]]}/><Watch x={206} y={36} text="Süre başlar"/></>}
   {index===1&&<Arrow points={[[218,70],[272,70]]}/>}
   {index===2&&<><Arrow points={[[238,36],[286,38],[302,58],[286,78],[238,82]]}/><Arrow points={[[132,70],[78,70]]}/></>}
   {index===3&&<><Arrow points={[[172,74],[172,132]]}/><Watch x={206} y={36} text="Süre durur"/></>}
  </>:<>
   <Scene name={index===1?'sts-stand':'sts-sit'} ghost={index===1||index===2?0:undefined} ghostName={index===1?'sts-lean':'sts-lift'}/>
   {index===1&&<Arrow points={[[222,150],[222,84]]}/>}{index===2&&<Arrow points={[[222,84],[222,150]]}/>}
   <Counter done={index===3?5:index===2?1:0}/>{index===0&&<Watch x={226} y={34} text="Süre başlar"/>}{index===3&&<Watch x={226} y={34} text="Süre durur"/>}
  </>;
 return <svg viewBox="0 0 360 250" role="img" aria-label={label}>{scene}</svg>;
}
