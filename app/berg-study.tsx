import {useId,useState} from 'react';
import {Button} from '@/components/ui/button';
import {BERG_CHANGE,BERG_ITEMS,BERG_MAX,BERG_SOURCES,bergChange} from './berg-data';
import {BergFigure} from './berg-figure';
import {StudySplit} from './clinical-study-layout';
import {DecimalInput,parseDecimal} from './decimal-input';
import {Disclosure} from './disclosure';

export default function BergStudy(){
 const id=useId(),[index,setIndex]=useState(0),item=BERG_ITEMS[index];
 return <><h3>Berg denge ölçeği</h3>
  <p className="berg-intro">14 günlük hareketle oturma ve ayakta durma dengesini ölçer. Her madde 0–4 puandır; toplam en çok {BERG_MAX}. Yüksek puan daha iyi denge demektir.</p>
  <StudySplit visual={<figure className="clinical-study-diagram">
   <BergFigure id={item.id}/>
   <figcaption aria-live="polite">{index+1}/{BERG_ITEMS.length} · {item.name} · Eğitim şeması</figcaption>
   <div className="clinical-study-actions">
    <Button variant="outline" disabled={index===0} onClick={()=>setIndex(index-1)}>Önceki madde</Button>
    <Button variant="outline" disabled={index===BERG_ITEMS.length-1} onClick={()=>setIndex(index+1)}>Sonraki madde</Button>
   </div>
  </figure>}>
   <label className="berg-select" htmlFor={id}>Madde<select id={id} value={index} onChange={event=>setIndex(Number(event.target.value))}>{BERG_ITEMS.map((x,i)=><option key={x.id} value={i}>{i+1}. {x.name}</option>)}</select></label>
   <dl className="clinical-study-facts">
    <div><dt>Ne yapar?</dt><dd>{item.task}</dd></div>
    <div><dt>Tam puan (4)</dt><dd>{item.full}</dd></div>
    <div><dt>Dikkat</dt><dd>{item.note}</dd></div>
   </dl>
   <p>Maddeler kısaltılarak anlatıldı. Hastaya uygularken 0–4 basamaklarının tamamını resmî formdan oku.</p>
   <a className="source-link" href={BERG_SOURCES[0].url} target="_blank" rel="noreferrer">Resmî formu aç (İngilizce)</a>
   <Disclosure title="Hazırlık ve puanlama"><ul className="berg-list">
    <li>Kronometre, cetvel, basamak, ayakkabı ya da terlik, biri kolçaklı biri kolçaksız iki sandalye (oturak 46–51 cm) hazırla. Yaklaşık 15–20 dakika sürer.</li>
    <li>Hareketi göster ya da anlat. Kişi düşebilir; yakınında dur.</li>
    <li>Gözetim, dokunma, yardım ya da fazla süre gerekirse puan düşer. İki basamak arasında kalırsan düşük olanı yaz.</li>
    <li>Baston ya da yürüteç kullanılmaz. Kişi maddeyi cihazsız yapamıyorsa 0 yaz.</li>
   </ul></Disclosure>
   <Disclosure title="14 madde ve tam puan ölçütü"><ol className="berg-list">{BERG_ITEMS.map(x=><li key={x.id}><strong>{x.name}:</strong> {x.full}</li>)}</ol></Disclosure>
   <Disclosure title="Puanı yorumla"><ul className="berg-list">
    <li><strong>Tek bir sınırla “düşer” ya da “düşmez” deme.</strong> Toplumda yaşayan 210 yaşlının izlendiği çalışmada 45 ve altı sınırı, sonradan düşenlerin yalnız %25’ini, birden çok düşenlerin %45’ini yakaladı.</li>
    <li>Puan düştükçe risk artar. 2018 derlemesi, ölçeğin düşme riskini belirlemek için tek başına kullanılmamasını önerir.</li>
    <li>Dengesi iyi kişilerde puan tavana yaklaşır ve küçük sorunları gizleyebilir. Yalnız bir madde oturmayı ölçtüğü için ayakta duramayan kişide de az bilgi verir.</li>
    <li>Türkçe sürüm 65 yaş üstü 60 sağlıklı gönüllüde güvenilir bulundu (gözlemciler arası ICC 0,97). Bu sayfadaki özet o çeviri değildir.</li>
   </ul></Disclosure>
   <Disclosure title="İki ölçümü karşılaştır"><BergChange/></Disclosure>
   <Disclosure title="Kaynaklar"><ul>{BERG_SOURCES.map(source=><li key={source.url}><a className="source-link" href={source.url} target="_blank" rel="noreferrer">{source.label}</a></li>)}</ul></Disclosure>
  </StudySplit></>;
}

function BergChange(){
 const [values,setValues]=useState(['38','44']),[first,second]=values.map(parseDecimal),result=bergChange(first,second);
 const text=!result?`İki ölçüm için de 0–${BERG_MAX} arasında tam sayı gir.`:
  result.change===0?'Puan değişmedi.':
  `${Math.abs(result.change)} puan ${result.change>0?'arttı':'azaldı'}. ${result.real?`Bu başlangıç puanında ${result.points} puan ve üstü gerçek değişim sayılır.`:`Bu başlangıç puanında en az ${result.points} puan gerekir; fark ölçüm hatası olabilir.`}`;
 return <><fieldset className="assessment-fields"><legend>Toplam puanlar</legend>
  {['İlk ölçüm','Son ölçüm'].map((label,i)=><label key={label}>{label} (0–{BERG_MAX})<DecimalInput whole value={values[i]} onValue={next=>setValues(values.map((v,j)=>j===i?next:v))}/></label>)}
  <p role="status">{text}</p></fieldset>
  <p>Gereken fark ilk puana göre değişir: {BERG_CHANGE.map(band=>`${band.from}–${band.to} için ${band.points}`).join(' · ')} puan. Bu değerler inme, Parkinson ya da yeni kalça protezi olmayan, 65 yaş üstü 118 kişide bulundu (%95 güven). Başka gruplarda farklıdır.</p></>;
}
