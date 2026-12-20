import {useId,useState} from 'react';
import {Button} from '@/components/ui/button';
import {ClinicalLink} from './clinical-navigation';
import {StudySplit} from './clinical-study-layout';
import {DecimalInput,parseDecimal} from './decimal-input';
import {Disclosure} from './disclosure';
import {GONIOMETRY_SOURCES} from './goniometry-data';
import {calculation,compareWithReference,REFERENCE,REFERENCE_AGES,referenceRange,type SpineMeasure} from './spine-measures-data';
import {measureView,SpineMeasureDrawing} from './spine-measure-drawing';

export default function SpineMeasureStudy({measure}:{measure:SpineMeasure}){
 const id=useId(),[phase,setPhase]=useState(0),[clear,setClear]=useState(0);
 return <><h3>{measure.title}</h3>
  <StudySplit visual={<figure className="clinical-study-diagram clinical-measure-graphic">
   <SpineMeasureDrawing id={measure.id} title={measure.title} phase={phase} phaseName={measure.phases[phase]} clear={clear/100}/>
   <figcaption>{measure.title} · {measureView(measure.id)} · Eğitim şeması</figcaption>
   <div className="clinical-angle-controls">
    <label htmlFor={id}>Saydamlık · altındaki iskelet <output htmlFor={id}>%{clear}</output></label>
    <input id={id} type="range" min="0" max="100" step="5" value={clear} aria-valuetext={`Yüzde ${clear}`} onChange={event=>setClear(Number(event.target.value))}/>
   </div>
   <div className="clinical-study-actions" role="group" aria-label="Ölçüm aşaması">{measure.phases.map((name,i)=><Button key={name} variant={phase===i?'default':'outline'} aria-pressed={phase===i} onClick={()=>setPhase(i)}>{name}</Button>)}</div>
  </figure>}>
   <dl className="clinical-study-facts">
    <div><dt>Gereç</dt><dd>{measure.equipment}</dd></div>
    <div><dt>Pozisyon</dt><dd>{measure.position}</dd></div>
    <div><dt>İşaretler</dt><dd>{measure.landmarks}</dd></div>
    <div><dt>Uygulama</dt><dd>{measure.steps}</dd></div>
    <div><dt>Kayıt</dt><dd>{measure.record}</dd></div>
    <div><dt>Dikkat</dt><dd>{measure.avoid}{measure.general&&' (Genel uygulama bilgisi; protokolde yer almaz.)'}</dd></div>
    {measure.expected&&<div><dt>Karşılaştırma değeri</dt><dd>{measure.expected}</dd></div>}
   </dl>
   {measure.note&&<p>{measure.note}</p>}
   {measure.reference&&<ReferenceCheck name={measure.reference}/>}
   <div className="clinical-study-actions"><ClinicalLink route={{lesson:'spine'}}>Omurgayı 3D modelde aç</ClinicalLink></div>
   <Disclosure title="Hesaplama alıştırması"><CalculationPractice id={measure.id}/></Disclosure>
   <Disclosure title="Kaynaklar"><ul>{measure.sources.map(key=><li key={key}><a className="source-link" href={GONIOMETRY_SOURCES[key].url} target="_blank" rel="noreferrer">{GONIOMETRY_SOURCES[key].label}</a></li>)}</ul></Disclosure>
  </StudySplit></>;
}

const show=(value:number)=>value.toLocaleString('tr-TR');
const VERDICT={below:'Aralığın altında',within:'Aralığın içinde',above:'Aralığın üstünde'} as const;
/** Places a measured value in the range found in healthy adults of the same age. */
export function ReferenceCheck({name}:{name:keyof typeof REFERENCE}){
 const id=useId(),[age,setAge]=useState<number>(25),[value,setValue]=useState('');
 const range=referenceRange(name,age)!,verdict=value===''?undefined:compareWithReference(name,age,parseDecimal(value)),unit=range.unit==='°'?'°':' '+range.unit;
 return <section aria-labelledby={id}><h4 id={id}>Yaşa göre sağlıklı aralık</h4>
  <p>{range.label} · {age} yaş: 100 sağlıklı kişiden 95’i <strong>{show(range.low)}–{show(range.high)}{unit}</strong> arasındadır. Ortanca {show(range.median)}{unit}.</p>
  <fieldset className="assessment-fields"><legend>Ölçtüğün değeri karşılaştır</legend>
   <label>En yakın yaş<select value={age} onChange={e=>setAge(Number(e.target.value))}>{REFERENCE_AGES.map(a=><option key={a} value={a}>{a}</option>)}</select></label>
   <label>Değer ({range.unit})<DecimalInput whole={range.unit==='°'} value={value} onValue={setValue}/></label></fieldset>
  {verdict&&<p role="status"><strong>{VERDICT[verdict]}.</strong> {verdict==='within'?'Yine de karşı tarafla ve önceki ölçümle karşılaştır.':'Tek başına tanı koydurmaz; ölçümü tekrarla ve diğer bulgularla birlikte yorumla.'}</p>}
  <p className="clinical-study-progress">Kaynak: MOBILITY çalışması, 20–69 yaş, 2,5–97,5 persentil.</p></section>;
}

function CalculationPractice({id}:{id:string}){
 const [question,setQuestion]=useState(()=>calculation(id)),[value,setValue]=useState(''),[checked,setChecked]=useState(false);
 const entered=parseDecimal(value),correct=Math.abs(entered-question.answer)<=question.tolerance+1e-9;
 return <div><p>{question.prompt}</p>
  <fieldset className="assessment-fields"><legend>Yanıtın</legend><label>Sonuç ({question.unit})<DecimalInput whole={question.unit==='°'} value={value} disabled={checked} onValue={setValue}/></label></fieldset>
  {checked?<><div className="clinical-study-feedback" data-result={correct?'correct':'incorrect'} role="status"><strong>{correct?'Doğru.':'Yanlış.'}</strong><p>Yanıt: {show(question.answer)}{question.unit==='°'?'°':' '+question.unit}. {question.how}</p></div>
   <Button onClick={()=>{setQuestion(calculation(id));setValue('');setChecked(false);}}>Yeni soru</Button></>:
   <Button disabled={!Number.isFinite(entered)} onClick={()=>setChecked(true)}>Kontrol et</Button>}
 </div>;
}
