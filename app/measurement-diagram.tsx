import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { FunctionalFigure } from './functional-figure';
import { PrincipleFigure } from './principle-figure';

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
    {mode!=='mmt'?<FunctionalFigure kind={mode} index={index} label={labels[index]}/>:<PrincipleFigure index={index} label={labels[index]}/>}
    <figcaption>{labels[index]}</figcaption>
    {mode==='mmt'&&index===2&&<p className="muscle-test-legend"><span data-mark="force">Direnç</span><span data-mark="hold">Önkolu sabitleme</span></p>}
    <div className="clinical-study-actions">
      <Button variant="outline" disabled={index===0} onClick={()=>setIndex(index-1)}>Önceki adım</Button>
      <Button variant="outline" disabled={index===labels.length-1} onClick={()=>setIndex(index+1)}>Sonraki adım</Button>
    </div>
  </figure>;
}
