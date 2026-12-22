import {useState} from 'react';
import ClinicalNavigation,{ClinicalLink} from './clinical-navigation';
import {ClinicalStudyPanel, StudySplit} from './clinical-study-layout';
import {DecimalInput,parseDecimal} from './decimal-input';
import {Disclosure} from './disclosure';
import {MeasureDiagram} from './measurement-diagram';
import GoniometryStudy,{GoniometryNav} from './goniometry-study';
import BergStudy from './berg-study';
import SpineMeasureStudy from './spine-measure-study';
import {spineMeasure,spineMeasureVariant} from './spine-measures-data';
import {GONIOMETRY,goniometryMove,goniometryVariant} from './goniometry-data';
import MuscleTestingStudy,{MuscleTestingNav,MuscleTestingPrinciples} from './muscle-testing-study';
import {GRADE_LABELS,muscleTest} from './muscle-testing-data';

const measures=[
  {id:'mmt',title:'Manuel kas testi · 0–5',equipment:'Sabit destek yüzeyi',position:'Ölçülecek hareketi ve kası seç. Pozisyonu ve stabilizasyonu iki taraf için standartlaştır.',
    steps:'Önce aktif hareketi gözle. Yerçekimine karşı hareket, dirence yanıt ve gerektiğinde yerçekimi azaltılmış konum bulgularını kaydet.',
    record:'Sağ 4/5 · sol 5/5 · el bileği ekstansiyonu',unit:'/5',labels:['Sağ','Sol'],samples:['4','5'],max:5,
    source:'https://www.msdmanuals.com/professional/neurologic-disorders/neurologic-examination/how-to-assess-muscle-strength'},
  {id:'tug',title:'Timed Up and Go',equipment:'Kollu sandalye, 3 m işaret ve kronometre',position:'Kişi sandalyede oturur. Yürüme yardımcı cihazı kullanılıyorsa kayda yaz.',
    steps:'Başla komutuyla süreyi başlat. Kişi kalkar, işarete yürür, döner ve yeniden oturur. Oturduğunda süreyi durdur.',
    record:'İlk ölçüm 14,2 sn · tekrar 12,8 sn · aynı yardımcı cihazla',unit:'sn',labels:['İlk ölçüm','Tekrar'],samples:['14,2','12,8'],max:3600,
    source:'https://www.sralab.org/rehabilitation-measures/timed-and-go'},
  {id:'sts',title:'5 Kez Otur-Kalk',equipment:'Sabit sandalye ve kronometre',position:'Başlangıçta kişi sandalyede oturur. Kol desteği ya da protokol değişikliği varsa kaydet.',
    steps:'Başla komutuyla süreyi başlat. Kişi beş kez ayağa kalkıp oturur. Beşinci oturuşta süreyi durdur.',
    record:'İlk ölçüm 17,4 sn · tekrar 15,9 sn · aynı sandalye ile',unit:'sn',labels:['İlk ölçüm','Tekrar'],samples:['17,4','15,9'],max:3600,
    source:'https://www.sralab.org/rehabilitation-measures/five-times-sit-stand-test'},
];

export function MeasureStudy({ variant }: {variant?:string}) {
  const test=muscleTest(variant),measure=measures.find(item=>item.id===variant),spine=spineMeasure(variant);
  const berg=variant==='berg',functional=berg||measure?.id==='tug'||measure?.id==='sts';
  const move=measure||test||spine||berg?undefined:goniometryMove(variant)??(variant?GONIOMETRY.find(item=>item.id==='knee-flexion')!:GONIOMETRY[0]);
  return <ClinicalStudyPanel title="Ölçüm ve fonksiyonel değerlendirme">
    <ClinicalNavigation active="measures"/>
    <div className="clinical-workbench-controls" aria-label="Ölçüm türü">
      <ClinicalLink route={{lesson:'measures',compare:'rom-shoulder-flexion'}} current={!!move||!!spine}>Eklem hareket açıklığı · gonyometri</ClinicalLink>
      <ClinicalLink route={{lesson:'measures',compare:'mmt'}} current={!!test||measure?.id==='mmt'}>Manuel kas testi</ClinicalLink>
      <ClinicalLink route={{lesson:'measures',compare:'tug'}} current={functional}>Fonksiyonel testler</ClinicalLink>
      {functional&&<div className="clinical-study-actions">
        <ClinicalLink route={{lesson:'measures',compare:'tug'}} current={measure?.id==='tug'}>Timed Up and Go</ClinicalLink>
        <ClinicalLink route={{lesson:'measures',compare:'sts'}} current={measure?.id==='sts'}>5 Kez Otur-Kalk</ClinicalLink>
        <ClinicalLink route={{lesson:'measures',compare:'berg'}} current={berg}>Berg denge ölçeği</ClinicalLink>
      </div>}
      {/* The selects stay mounted while the study below changes, so keyboard focus is kept. */}
      {(move||spine)&&<GoniometryNav joint={(move??spine)!.joint} current={move?goniometryVariant(move.id):spineMeasureVariant(spine!.id)}/>}
      {(test||measure?.id==='mmt')&&<MuscleTestingNav test={test}/>}
    </div>
    {move&&<GoniometryStudy key={move.id} move={move}/>}
    {spine&&<SpineMeasureStudy key={spine.id} measure={spine}/>}
    {test&&<MuscleTestingStudy key={test.id} test={test}/>}
    {berg&&<BergStudy/>}
    {measure&&<><h3>{measure.title}</h3>
    <StudySplit key={measure.id} visual={<MeasureDiagram kind={measure.id}/>}>
      <dl className="clinical-study-facts">
        <div><dt>Ekipman</dt><dd>{measure.equipment}</dd></div>
        <div><dt>Pozisyon ve hazırlık</dt><dd>{measure.position}</dd></div>
        <div><dt>Uygulama</dt><dd>{measure.steps}</dd></div>
      </dl>
      {measure.id==='mmt'&&<Disclosure title="Kas kuvveti dereceleri · 0–5"><ol className="clinical-study-grades" start={0}>
        {GRADE_LABELS.map(grade=>
          <li key={grade}>{grade}</li>)}
      </ol></Disclosure>}
      {measure.id==='mmt'&&<MuscleTestingPrinciples/>}
      <Disclosure title="Örnek ölçümü dene"><p>{measure.record}</p><MeasureExample key={measure.id} measure={measure}/></Disclosure>
      <div className="clinical-study-actions">
        {measure.id==='mmt'&&<ClinicalLink route={{lesson:'neuro-exam',compare:'motor'}}>Kas ve innervasyonu çalış</ClinicalLink>}
      </div>
      <a className="source-link" href={measure.source} target="_blank" rel="noreferrer">Uygulama kaynağı</a>
    </StudySplit></>}
  </ClinicalStudyPanel>;
}

function MeasureExample({ measure }: { measure:typeof measures[number] }) {
  const [values,setValues]=useState(measure.samples);
  const valid=values.map(parseDecimal).every(value=>value<=measure.max&&(measure.id!=='mmt'||Number.isInteger(value)));
  return <fieldset className="assessment-fields">
    <legend>Kayıt alıştırması</legend>
    {measure.labels.map((label,i)=><label key={label}>{label} ({measure.unit})
      <DecimalInput whole={measure.id==='mmt'} value={values[i]} onValue={next=>setValues(values.map((v,j)=>j===i?next:v))}/>
    </label>)}
    <p role="status">{valid?measure.labels.map((label,i)=>label+' '+parseDecimal(values[i]).toLocaleString('tr-TR')+(measure.id==='mmt'?'':' ')+measure.unit).join(' · '):'İki ölçüm için de geçerli bir değer gir.'}</p>
  </fieldset>;
}
