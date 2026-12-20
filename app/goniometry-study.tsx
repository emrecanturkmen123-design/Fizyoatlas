import {useState} from 'react';
import {Button} from '@/components/ui/button';
import {ClinicalLink} from './clinical-navigation';
import {StudySplit} from './clinical-study-layout';
import {DecimalInput,parseDecimal} from './decimal-input';
import {Disclosure} from './disclosure';
import {Goniometer,GoniometerDrawing} from './goniometer';
import {MeasurePicker} from './measure-picker';
import {randomSeed} from './random-seed';
import {GONIOMETRY,GONIOMETRY_JOINTS,GONIOMETRY_SOURCES,goniometryVariant,placementRound,readingOk,type GoniometryJoint,type GoniometryMove} from './goniometry-data';
import {REFERENCE,SPINE_MEASURES,spineMeasureVariant} from './spine-measures-data';
import {ReferenceCheck} from './spine-measure-study';
import {muscleFor} from './education-data';

/** Region and movement selects; the spine also lists its tape, wall and inclinometer measurements. */
export function GoniometryNav({joint,current}:{joint:GoniometryJoint;current:string}){
 const moves=(key:string)=>GONIOMETRY.filter(m=>m.joint===key).map(m=>({value:goniometryVariant(m.id),label:m.name}));
 const measures=SPINE_MEASURES.filter(m=>m.joint===joint).map(m=>({value:spineMeasureVariant(m.id),label:m.name}));
 return <MeasurePicker regions={Object.entries(GONIOMETRY_JOINTS).map(([key,label])=>({value:moves(key)[0].value,label}))} region={moves(joint)[0].value}
  itemLabel={measures.length>0?'Hareket / ölçüm':'Hareket'} items={[{label:'Gonyometri',options:moves(joint)},{label:'Gonyometre dışı ölçümler',options:measures}]} item={current}/>;
}
const EXPECTED={aaos:'AAOS',table:'McGraw-Hill tablosu',cfr:'38 CFR 4.71a · ABD mevzuatı'} as const;

export default function GoniometryStudy({move}:{move:GoniometryMove}){
 return <>
  <h3>Gonyometri · {move.title}</h3>
  <StudySplit visual={<Goniometer key={move.id} move={move}/>}>
   <dl className="clinical-study-facts">
    <div><dt>Pozisyon</dt><dd>{move.position}</dd></div>
    <div><dt>Eksen</dt><dd>{move.axis}</dd></div>
    <div><dt>Sabit kol</dt><dd>{move.fixed}</dd></div>
    <div><dt>Hareketli kol</dt><dd>{move.moving}</dd></div>
    {move.start&&<div><dt>Başlangıç</dt><dd>Kollar arasında 90° vardır. Hareket açısı, bu başlangıçtan ne kadar uzaklaştığıdır.</dd></div>}
    <div><dt>Hareket</dt><dd>{move.action}</dd></div>
    <div><dt>Dikkat</dt><dd>{move.avoid}{move.general&&' (Genel uygulama bilgisi; protokolde yer almaz.)'}</dd></div>
    <div><dt>Beklenen açıklık</dt><dd><strong>0–{move.expected}°</strong> ({EXPECTED[move.expectedFrom??'aaos']})
     {move.table!==undefined&&move.table!==move.expected&&<> · McGraw-Hill tablosunda 0–{move.table}°</>}
     {move.cdc&&<><br/>CDC ölçümü, 20–44 yaş ortalaması: kadın {move.cdc[0]}° · erkek {move.cdc[1]}°</>}
     {move.also?.map(line=><span key={line}><br/>{line}</span>)}</dd></div>
   </dl>
   {move.note&&<p>{move.note}</p>}
   {move.id in REFERENCE&&<ReferenceCheck name={move.id as keyof typeof REFERENCE}/>}
   {move.muscles&&<><h4>Hareketi yapan kaslar</h4><div className="clinical-study-actions">{move.muscles.map(key=><ClinicalLink key={key} route={{lesson:'study',muscle:key}}>{muscleFor(key)?.name??key}</ClinicalLink>)}</div></>}
   <p>Yaş, cinsiyet ve ölçüm yöntemi sonucu değiştirir. Önce karşı tarafla karşılaştır; aktif ya da pasif ölçtüğünü ve ağrıyı kayda yaz.</p>
   {move.model&&<div className="clinical-study-actions"><ClinicalLink route={move.model}>{move.model.lesson==='spine'?'Omurgayı 3D modelde aç':'Hareketi 3D modelde aç'}</ClinicalLink></div>}
   <Disclosure title="Yerleşim alıştırması · 5 soru"><PlacementPractice key={move.joint} joint={move.joint}/></Disclosure>
   <Disclosure title="Açı okuma alıştırması"><ReadingPractice key={move.id} move={move}/></Disclosure>
   <Disclosure title="Kaynaklar"><ul>{move.sources.map(key=><li key={key}><a className="source-link" href={GONIOMETRY_SOURCES[key].url} target="_blank" rel="noreferrer">{GONIOMETRY_SOURCES[key].label}</a></li>)}</ul></Disclosure>
  </StudySplit>
 </>;
}

function PlacementPractice({joint}:{joint:GoniometryJoint}){
 const [scope,setScope]=useState<'joint'|'all'>('joint'),[seed,setSeed]=useState(randomSeed),[index,setIndex]=useState(0),[choice,setChoice]=useState(''),[score,setScore]=useState(0);
 const questions=placementRound(seed,scope==='joint'?joint:undefined),question=questions[index];
 const restart=(next=scope)=>{setScope(next);setSeed(seed+1);setIndex(0);setChoice('');setScore(0);};
 if(!question)return <div><p role="status">{questions.length} sorudan {score} doğru.</p><div className="clinical-study-actions"><Button onClick={()=>restart()}>Yeni tur</Button>
  <Button variant="outline" onClick={()=>restart(scope==='joint'?'all':'joint')}>{scope==='joint'?'Bütün eklemlerden sor':'Yalnız '+GONIOMETRY_JOINTS[joint].toLocaleLowerCase('tr')}</Button></div></div>;
 return <div>
  <p className="clinical-study-progress">Soru {index+1} / {questions.length}</p><p>{question.prompt}</p>
  <div className="clinical-study-choices" role="group" aria-label="Yanıt seçenekleri">{question.choices.map(value=><Button key={value} variant="outline" disabled={!!choice} aria-pressed={choice===value}
   data-correct={choice&&value===question.answer||undefined} onClick={()=>{setChoice(value);if(value===question.answer)setScore(score+1);}}>{value}</Button>)}</div>
  {choice&&<div className="clinical-study-feedback" data-result={choice===question.answer?'correct':'incorrect'} role="status"><strong>{choice===question.answer?'Doğru.':'Yanlış.'}</strong>
   {choice!==question.answer&&<p>Doğru yanıt: {question.answer}</p>}</div>}
  {choice&&<Button onClick={()=>{setIndex(index+1);setChoice('');}}>{index+1<questions.length?'Sonraki soru':'Sonucu gör'}</Button>}
 </div>;
}

function ReadingPractice({move}:{move:GoniometryMove}){
 const pick=(previous=-1)=>{const steps=Math.floor(move.expected/5);let value=previous;while(value===previous)value=5*(1+Math.floor(Math.random()*steps));return value;};
 const [angle,setAngle]=useState(()=>pick()),[value,setValue]=useState(''),[checked,setChecked]=useState(false);
 const entered=parseDecimal(value),correct=readingOk(entered,angle);
 return <div>
  <figure className="clinical-study-diagram"><GoniometerDrawing move={move} angle={angle} showAngle={checked}/></figure>
  <fieldset className="assessment-fields"><legend>Hareketli kolun gösterdiği açı</legend><label>Okuduğun değer (°)
   <DecimalInput whole value={value} disabled={checked} onValue={setValue}/></label></fieldset>
  {checked?<><div className="clinical-study-feedback" data-result={correct?'correct':'incorrect'} role="status"><strong>{correct?'Doğru okudun.':'Tekrar bak.'}</strong><p>Gösterilen açı {angle}°. Bu alıştırmada ±5° kabul edilir.</p></div>
   <Button onClick={()=>{setAngle(pick(angle));setValue('');setChecked(false);}}>Yeni açı</Button></>:
   <Button disabled={!Number.isFinite(entered)} onClick={()=>setChecked(true)}>Kontrol et</Button>}
 </div>;
}
