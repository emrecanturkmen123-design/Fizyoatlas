import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { FunctionalFigure } from './functional-figure';

const stages={
  tug:['Sandalyeden kalk','3 m işarete yürü','Dön ve geri yürü','Sandalyeye otur'],
  sts:['Başlangıçta otur','Tam ayağa kalk','Tekrar otur','Beşinci oturuşta bitir'],
  mmt:['Önkolu destekle','El bileği ekstansiyonunu gözle','El sırtına kontrollü direnç uygula'],
} as const;
const measures=['mmt','tug','sts'] as const;

export function MeasureDiagram({kind}:{kind:string}){
  const [index,setIndex]=useState(0);
  const mode=measures.find(item=>item===kind)??'mmt';
  const labels=stages[mode];
  return <figure className="clinical-study-diagram">
    {mode!=='mmt'?<FunctionalFigure kind={mode} index={index} label={labels[index]}/>:<svg viewBox="0 0 360 220" role="img" aria-label={labels[index]}>
        <path className="study-surface" d="M37 126 H205 V202"/>
        <path className="study-limb-line" d="M56 105 H207"/>
        <path className="study-limb-line" d={index===0?'M207 105 H270':'M207 105 L265 78'}/>
        <circle className="study-target" cx="207" cy="105" r="7"/>
        {index===2&&<path className="study-motion" d="M255 43 V70 M245 60 L255 70 L265 60"/>}
    </svg>}
    <figcaption>{labels[index]}</figcaption>
    <div className="clinical-study-actions">
      <Button variant="outline" disabled={index===0} onClick={()=>setIndex(index-1)}>Önceki adım</Button>
      <Button variant="outline" disabled={index===labels.length-1} onClick={()=>setIndex(index+1)}>Sonraki adım</Button>
    </div>
  </figure>;
}
