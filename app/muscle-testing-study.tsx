import {useId,useState} from 'react';
import {Button} from '@/components/ui/button';
import {ClinicalLink} from './clinical-navigation';
import {StudySplit} from './clinical-study-layout';
import {Disclosure} from './disclosure';
import {muscleFor} from './education-data';
import {goniometryVariant} from './goniometry-data';
import {MeasurePicker} from './measure-picker';
import {MuscleTestDrawing,testDrawingView,testHasHands,testHasHold} from './muscle-test-drawing';
import {randomSeed} from './random-seed';
import {gradingRound,mmtVariant,MMT_REGIONS,MMT_SOURCES,MUSCLE_TESTS,POSTURES,techniqueRound,type MmtQuestion,type MmtRegion,type MuscleTest} from './muscle-testing-data';

const GENERAL=' (Genel uygulama bilgisi; bağlantılı kaynaklarda yer almaz.)';

export function MuscleTestingNav({test}:{test?:MuscleTest}){
 const tests=(region:string)=>MUSCLE_TESTS.filter(t=>t.region===region).map(t=>({value:mmtVariant(t.id),label:t.name}));
 return <MeasurePicker regions={[{value:'mmt',label:'Dereceler ve ilkeler'},...Object.entries(MMT_REGIONS).map(([region,label])=>({value:tests(region)[0].value,label}))]}
  region={test?tests(test.region)[0].value:'mmt'} itemLabel="Test" items={test?[{label:'Test',options:tests(test.region)}]:[]} item={test&&mmtVariant(test.id)}/>;
}

export default function MuscleTestingStudy({test}:{test:MuscleTest}){
 const [clear,setClear]=useState(0),id=useId();
 const extra=(field:NonNullable<MuscleTest['general']>[number])=>test.general?.includes(field)?GENERAL:'';
 return <>
  <h3>Manuel kas testi · {test.title}</h3>
  <StudySplit visual={<figure className="clinical-study-diagram clinical-measure-graphic">
   <MuscleTestDrawing id={test.id} title={test.title} clear={clear/100}/>
   <figcaption>{testDrawingView(test.id)} · Eğitim şeması</figcaption>
   <div className="clinical-angle-controls">
    <label htmlFor={id}>Saydamlık · kemikler ve test edilen kaslar <output htmlFor={id}>%{clear}</output></label>
    <input id={id} type="range" min="0" max="100" step="5" value={clear} aria-valuetext={`Yüzde ${clear}`} onChange={event=>setClear(Number(event.target.value))}/>
   </div>
   <p className="muscle-test-legend"><span data-mark="force">{testHasHands(test.id)?'Direnç':'Vücut ağırlığı'}</span>{testHasHold(test.id)&&<span data-mark="hold">Sabitleme veya destek</span>}</p>
  </figure>}>
   <p><strong>Kaslar:</strong> {[...test.muscles.map(key=>muscleFor(key)?.name??key),...(test.others?[test.others]:[])].join(', ')}</p>
   <h4>Derece 3–5 · {POSTURES[test.postures[0]].toLocaleLowerCase('tr')}</h4>
   <dl className="clinical-study-facts">
    <div><dt>Pozisyon</dt><dd>{test.position}</dd></div>
    <div><dt>Hareket</dt><dd>{test.action}</dd></div>
    <div><dt>Sabitleme</dt><dd>{test.stabilize}{extra('stabilize')}</dd></div>
    <div><dt>Direnç</dt><dd>{test.resist}{extra('resist')}</dd></div>
   </dl>
   <h4>Yerçekimine karşı yapamıyorsa</h4>
   <dl className="clinical-study-facts">
    <div><dt>Derece 2</dt><dd>{test.weak}{extra('weak')}</dd></div>
    <div><dt>Derece 0–1 · palpasyon</dt><dd>{test.palpate}{extra('palpate')}</dd></div>
    <div><dt>Dikkat</dt><dd>{test.avoid}{extra('avoid')}</dd></div>
   </dl>
   {test.note&&<p>{test.note}</p>}
   <div className="clinical-study-actions">
    {test.muscles.map(key=><ClinicalLink key={key} route={{lesson:'study',muscle:key}}>{muscleFor(key)?.name} · 3D kart</ClinicalLink>)}
    {test.gonio&&<ClinicalLink route={{lesson:'measures',compare:goniometryVariant(test.gonio)}}>Aynı hareketin gonyometrisi</ClinicalLink>}
   </div>
   <Disclosure title="Pozisyon ve direnç alıştırması · 5 soru"><TechniquePractice key={test.region} region={test.region}/></Disclosure>
   <Disclosure title="Kaynaklar"><ul>{test.sources.map(key=><li key={key}><a className="source-link" href={MMT_SOURCES[key].url} target="_blank" rel="noreferrer">{MMT_SOURCES[key].label}</a></li>)}</ul></Disclosure>
  </StudySplit>
 </>;
}

export function MuscleTestingPrinciples(){
 return <>
  <Disclosure title="Testin sırası"><ol className="clinical-study-grades">
   <li>Önce sağlam tarafı test et; kişinin beklenen gücünü görürsün.</li>
   <li>Hareketi anlat ve göster. Eklem açıklığını ve ağrıyı kontrol et.</li>
   <li>Proksimal segmenti sabitle ve hareketi yerçekimine karşı yaptır.</li>
   <li>Tam açıklığı tamamlıyorsa derece en az 3’tür. Direnci ancak bundan sonra ver.</li>
   <li>Direnci segmentin distaline, hareketin tersi yönde ve kademeli uygula. Yaklaşık 3 saniye tut.</li>
   <li>Yerçekimine karşı yapamıyorsa yerçekimi azaltılmış pozisyona geç. Hareket yoksa kası palpe et.</li>
  </ol></Disclosure>
  <Disclosure title="Sonucu değiştirenler"><ul className="clinical-study-grades">
   <li>Derece 4 ve 5 testi yapanın gücünden etkilenir. Küçük farkları dinamometre daha iyi gösterir.</li>
   <li>Direnci eklemden uzağa koymak kuvvet kolunu uzatır ve testi zorlaştırır. Her seferinde aynı noktayı kullan.</li>
   <li>Ağrı tam eforu engelliyorsa sonucu kas gücü olarak yorumlama; ağrıyı kayda yaz.</li>
   <li>Kaynaklar derece 2’yi farklı tanımlar: NIEHS tam açıklık ister ve kısmi açıklığa 2− der. KUMC yerçekimi azaltıldığında herhangi bir hareketi 2 sayar.</li>
  </ul></Disclosure>
  <Disclosure title="Derecelendirme alıştırması · 6 durum"><GradingPractice/></Disclosure>
  <Disclosure title="İlkelerin kaynakları"><ul>{(['principles','niehs','kumc'] as const).map(key=><li key={key}><a className="source-link" href={MMT_SOURCES[key].url} target="_blank" rel="noreferrer">{MMT_SOURCES[key].label}</a></li>)}</ul></Disclosure>
 </>;
}

function Round({questions,children,compact}:{questions:MmtQuestion[];children:React.ReactNode;compact?:boolean}){
 const [index,setIndex]=useState(0),[choice,setChoice]=useState(''),[score,setScore]=useState(0),question=questions[index];
 if(!question)return <div><p role="status">{questions.length} sorudan {score} doğru.</p><div className="clinical-study-actions">{children}</div></div>;
 return <div>
  <p className="clinical-study-progress">Soru {index+1} / {questions.length}</p><p>{question.prompt}</p>
  <div className={compact?'clinical-study-choices muscle-grade-choices':'clinical-study-choices'} role="group" aria-label={compact?'Kas kuvveti derecesi':'Yanıt seçenekleri'}>{question.choices.map(value=><Button key={value} variant="outline" disabled={!!choice} aria-pressed={choice===value}
   data-correct={choice&&value===question.answer||undefined} onClick={()=>{setChoice(value);if(value===question.answer)setScore(score+1);}}>{value}</Button>)}</div>
  {choice&&<div className="clinical-study-feedback" data-result={choice===question.answer?'correct':'incorrect'} role="status"><strong>{choice===question.answer?'Doğru.':'Yanlış.'}</strong>
   {choice!==question.answer&&!compact&&<p>Doğru yanıt: {question.answer}</p>}{question.why&&<p>{question.why}</p>}</div>}
  {choice&&<Button onClick={()=>{setIndex(index+1);setChoice('');}}>{index+1<questions.length?'Sonraki soru':'Sonucu gör'}</Button>}
 </div>;
}
function TechniquePractice({region}:{region:MmtRegion}){
 const [all,setAll]=useState(false),[seed,setSeed]=useState(randomSeed);
 return <Round key={seed+':'+all} questions={techniqueRound(seed,all?undefined:region)}>
  <Button onClick={()=>setSeed(seed+1)}>Yeni tur</Button>
  <Button variant="outline" onClick={()=>{setAll(!all);setSeed(seed+1);}}>{all?'Yalnız '+MMT_REGIONS[region].toLocaleLowerCase('tr'):'Bütün bölgelerden sor'}</Button>
 </Round>;
}
function GradingPractice(){
 const [seed,setSeed]=useState(randomSeed);
 return <Round key={seed} compact questions={gradingRound(seed)}><Button onClick={()=>setSeed(seed+1)}>Yeni tur</Button></Round>;
}
