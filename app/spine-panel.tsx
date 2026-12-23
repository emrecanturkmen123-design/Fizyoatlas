import {Suspense} from 'react';
import {lazyPart} from './chunk-recovery';
import type {Atlas,Part} from './anatomy';
import {Button} from '@/components/ui/button';
import {ClinicalLink} from './clinical-navigation';
import {SPINE_REGIONS,spineRegion,vertebraLabel,type SpineRegion} from './spine';
import {spineVariant,SPINE_PAGES} from './spine-clinic-route';
import {spineLevel,SPINE_LEVELS,type SpineLevel} from './spine-level-data';
import './spine-clinic.css';

const SpineLevelCard=lazyPart(()=>import('./spine-levels'));
const LETTER:Partial<Record<SpineRegion,string>>={cervical:'C',thoracic:'T',lumbar:'L'};

export default function SpinePanel({atlas,selected,value,onRegion,onLevel,onClose}:{atlas?:Atlas;selected?:Part;value:SpineRegion|'all';onRegion:(r?:SpineRegion)=>void;onLevel:(level:SpineLevel)=>void;onClose:()=>void}){
 const label=selected?vertebraLabel(selected):undefined,level=spineLevel(label?.code),region=selected?spineRegion(selected):value==='all'?undefined:value;
 const chips=region&&LETTER[region]?SPINE_LEVELS.filter(l=>l[0]===LETTER[region]):[];
 return <section className="learning-panel spine-panel cmp-spine glass" aria-label="Omurga bölgeleri">
  <div className="panel-heading"><strong>Omurga</strong><Button variant="ghost" onClick={onClose}>Geri</Button></div>
  {!label&&<p>Modelde bir omura tıkla; yeri, kökü ve dikkat edilecekler burada açılır. Çift tıklayınca model o omura yaklaşır.</p>}
  <div className="spine-selection" role="status" aria-live="polite" aria-atomic="true">{label?<><small>SEÇİLEN YAPI</small><strong>{label.code}</strong><span>{label.name}</span></>:<span>Henüz bir omur seçmedin.</span>}</div>
  {chips.length>0&&<div className="spine-chips" role="group" aria-label="Omur seç">{chips.map(l=><Button key={l} variant="outline" aria-current={l===level||undefined} onClick={()=>onLevel(l)}>{l}</Button>)}</div>}
  {level&&<Suspense fallback={<p role="status">Kart yükleniyor…</p>}><SpineLevelCard atlas={atlas} level={level}/></Suspense>}
  {label&&!level&&<p className="context-note">{SPINE_REGIONS.find(r=>r.id===region)?.note}</p>}
  <Button variant={value==='all'?'default':'outline'} onClick={()=>onRegion()}>Tüm omurgayı göster</Button>
  <div className="spine-regions">{SPINE_REGIONS.map(r=><Button className="spine-region" key={r.id} variant="outline" aria-pressed={value===r.id} onClick={()=>onRegion(r.id)}><span className="spine-swatch" style={{background:r.color}}/><span><strong>{r.name}</strong><small>{r.range}</small></span><span aria-hidden="true">→</span></Button>)}</div>
  {!label&&<p className="context-note">{value==='all'?'Renkler kemik bölgelerini ayırır; diskler ve çevre iskelet soluk gösterilir.':SPINE_REGIONS.find(r=>r.id===value)?.note}</p>}
  <h3 className="spine-more">İlgili sayfalar</h3>
  <div className="clinical-study-actions">{SPINE_PAGES.map(p=><ClinicalLink key={p.id} route={{lesson:'spine-topic',compare:spineVariant(p.id)}}>{p.label}</ClinicalLink>)}<ClinicalLink route={{lesson:'clinical',clinicalMode:'dermatomes'}}>Duyu haritası</ClinicalLink><ClinicalLink route={{lesson:'nerve-cards'}}>Sinir kartları</ClinicalLink><ClinicalLink route={{lesson:'measures',compare:'rom-neck-flexion'}}>Boyun hareketini ölç</ClinicalLink><ClinicalLink route={{lesson:'measures',compare:'rom-trunk-flexion'}}>Gövde ve bel hareketini ölç</ClinicalLink></div>
  <p className="context-note">Referans anatomi modelidir. Koksiks ayrı kaynak yüzeyiyle hizalanmıştır; kişiye özgü değildir.</p>
  <a className="source-link" href="https://openstax.org/books/anatomy-and-physiology-2e/pages/7-3-the-vertebral-column" target="_blank" rel="noreferrer">Anatomi kaynağı · OpenStax ↗</a>
 </section>;
}
