import {useId,useState} from 'react';
import {Button} from '@/components/ui/button';
import {BREATH_PHASES,BREATHING_SOURCES,LUNG_CAPACITIES,LUNG_VOLUMES,litres,litreText,VOLUME_ORDER,type VolumeId} from './breathing-data';
import {BreathingFigure,LungVolumeFigure,type BreathView} from './breathing-figure';
import {ClinicalLink} from './clinical-navigation';
import {ClinicalStudyPanel,StudySplit} from './clinical-study-layout';
import {Disclosure} from './disclosure';

export default function BreathingStudy(){
 const [index,setIndex]=useState(0),[view,setView]=useState<BreathView>('front'),phase=BREATH_PHASES[index];
 return <ClinicalStudyPanel title="Solunum">
  <p className="berg-intro">Nefes alırken ve verirken hangi kaslar çalışır, göğüs kafesi nasıl değişir? Evreyi seç, çizimde izle.</p>
  <StudySplit visual={<figure className="clinical-study-diagram">
   <BreathingFigure phase={phase.id} view={view}/>
   <figcaption aria-live="polite">{phase.name} · Bordo: kasılan kaslar · Hareket belirginleştirildi</figcaption>
   <div className="clinical-study-actions" role="group" aria-label="Görünüm">
    <Button variant={view==='front'?'default':'outline'} aria-pressed={view==='front'} onClick={()=>setView('front')}>Önden</Button>
    <Button variant={view==='side'?'default':'outline'} aria-pressed={view==='side'} onClick={()=>setView('side')}>Yandan</Button>
   </div>
  </figure>}>
   <div className="breath-phases" role="group" aria-label="Solunum evresi">{BREATH_PHASES.map((x,i)=><Button key={x.id} variant={i===index?'default':'outline'} aria-pressed={i===index} onClick={()=>setIndex(i)}>{x.name}</Button>)}</div>
   <dl className="clinical-study-facts">
    <div><dt>Kaslar</dt><dd>{phase.muscles}</dd></div>
    <div><dt>Ne değişir?</dt><dd>{phase.change}</dd></div>
    <div><dt>Akciğerde kalan hava</dt><dd>Yaklaşık {litreText(litres(phase.holds))} (ortalama yetişkin erkek)</dd></div>
   </dl>
   <Disclosure title="Kaburgalar nasıl hareket eder?"><ul className="berg-list">
    <li><strong>Kova sapı:</strong> Kaburganın yan kısmı yukarı ve dışa açılır, göğüs yanlara genişler. Önden görünümde izle.</li>
    <li><strong>Tulumba kolu:</strong> Kaburganın ön ucu sternumla birlikte yukarı ve öne gider, göğüs önden arkaya genişler. Yandan görünümde izle.</li>
    <li>Diyafram tek başına kasılırsa göğüs kafesinin büyük bir bölümü içeri çekilir. Kaburgaları kaldıran kaslar bunu dengeler.</li>
    <li>Skalenler çoğu kitapta yardımcı kas diye geçer. EMG çalışmasında sakin solunumda da hep etkindiler.</li>
   </ul></Disclosure>
   <Disclosure title="Solunumu gözlemle"><ul className="berg-list">
    <li><strong>Hız:</strong> Yetişkinde dinlenirken dakikada 12–18 solunum beklenir. Kişi fark ederse solunumunu değiştirebilir; haber vermeden say.</li>
    <li><strong>Yer ve simetri:</strong> Karın ve göğüs birlikte mi genişliyor, iki yan eşit mi?</li>
    <li><strong>Çaba:</strong> Dinlenirken sternokleidomastoid belirginleşiyor ya da karın kasları nefes verirken kasılıyorsa not et.</li>
    <li><strong>Paradoks:</strong> Nefes alırken karnın içeri çekilmesi beklenmez; diyaframın yeterince çalışmadığını düşündürür.</li>
   </ul></Disclosure>
   <Disclosure title="Solunum egzersizleri ve kanıt"><ul className="berg-list">
    <li><strong>Büzük dudak:</strong> Burundan nefes al, dudaklarını büzüp yavaşça ver. KOAH’ta egzersiz sırasında solunum hızını ve dakikadaki hava miktarını azaltır; yürüme mesafesine etkisi kesin değildir.</li>
    <li><strong>Diyafram solunumu:</strong> Karnı genişleterek nefes alınır. KOAH’taki kanıt karışıktır. Nefes darlığı ya da yorgunluk artarsa, nefes alırken karın içeri çekilirse bırak.</li>
    <li><strong>Öne eğilerek dinlenme:</strong> KOAH’ta nefes darlığını azaltmak için kullanılır.</li>
    <li>73 çalışmanın 2024 derlemesinde solunum teknikleri KOAH ve astımda yaşam kalitesini artırdı. Nefes darlığındaki azalma küçüktü.</li>
    <li>Bu teknikler egzersiz eğitiminin yerini tutmaz.</li>
   </ul></Disclosure>
   <Disclosure title="Ne zaman hemen 112 aranır?"><p>Şiddetli nefes darlığı, göğüste sıkışma ya da ağırlık, dudak veya ciltte morarma ya da solukluk, ani bilinç bulanıklığı varsa egzersiz yaptırma, 112’yi ara.</p></Disclosure>
   <h4>İlgili konular</h4>
   <div className="clinical-study-actions">
    <ClinicalLink route={{lesson:'study',muscle:'diaphragm'}}>Diyafram kartı</ClinicalLink>
    <ClinicalLink route={{lesson:'study',nerve:'phrenic'}}>N. phrenicus</ClinicalLink>
    <ClinicalLink route={{lesson:'measures',compare:'omurga-chest'}}>Göğüs ekspansiyonunu ölç</ClinicalLink>
    <ClinicalLink route={{lesson:'posture'}}>Postür konusu</ClinicalLink>
   </div>
  </StudySplit>
  <LungVolumes/>
  <Disclosure title="Kaynaklar"><ul>{BREATHING_SOURCES.map(source=><li key={source.url}><a className="source-link" href={source.url} target="_blank" rel="noreferrer">{source.label}</a></li>)}</ul></Disclosure>
 </ClinicalStudyPanel>;
}

function LungVolumes(){
 const id=useId(),[selected,setSelected]=useState('tv'),capacity=LUNG_CAPACITIES.find(x=>x.id===selected),item=capacity??LUNG_VOLUMES[selected as VolumeId];
 return <><h3>Akciğer hacimleri ve kapasiteleri</h3>
  <StudySplit visual={<figure className="clinical-study-diagram"><LungVolumeFigure selected={selected}/><figcaption aria-live="polite">{item.name} ({item.short}) · Ortalama yetişkin erkek</figcaption></figure>}>
   <label className="berg-select" htmlFor={id}>Hacim ya da kapasite<select id={id} value={selected} onChange={event=>setSelected(event.target.value)}>
    <optgroup label="Hacimler">{[...VOLUME_ORDER].reverse().map(v=><option key={v} value={v}>{LUNG_VOLUMES[v].name} ({LUNG_VOLUMES[v].short})</option>)}</optgroup>
    <optgroup label="Kapasiteler">{LUNG_CAPACITIES.map(c=><option key={c.id} value={c.id}>{c.name} ({c.short})</option>)}</optgroup>
   </select></label>
   <dl className="clinical-study-facts">
    <div><dt>Nedir?</dt><dd>{item.text}</dd></div>
    {capacity?<div><dt>Nasıl bulunur?</dt><dd>{capacity.parts.map(p=>`${LUNG_VOLUMES[p].short} ${litreText(LUNG_VOLUMES[p].litres)}`).join(' + ')} = {litreText(litres(capacity.parts))}</dd></div>:<div><dt>Yaklaşık değer</dt><dd>{litreText(LUNG_VOLUMES[selected as VolumeId].litres)}</dd></div>}
   </dl>
   <p>Değerler boya, yaşa ve cinsiyete göre değişir; total kapasite kadınlarda yaklaşık 4,2 litredir. Hastanın sonucunu bu sayılarla değil, kendi beklenen değeriyle karşılaştır.</p>
  </StudySplit></>;
}
