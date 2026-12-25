import {useBackLayer} from './back-layers';
import {useEffect,useRef,useState} from 'react';
import {Button} from '@/components/ui/button';
import {MUSCLES,elementsFor} from './education-data';
import {MUSCLE_GROUPS} from './attachments';
import {NERVES,nerveParts,type Nerve} from './innervation';
import {CLINICAL_STRUCTURES,geometryLabel} from './clinical-structures';
import {BONES,BONE_GROUPS} from './bone-index';
import {STUDY_REGIONS,muscleRegion} from './study-map';
import type {Atlas} from './anatomy';
type Tab='muscles'|'nerves'|'connective'|'bones';
export default function AtlasIndex({ready,atlas,selectedKey,activeTab,onTabChange,region:controlledRegion,onRegionChange,onStructure,onBone,onMuscle,onNerve,onSpine,onLab}:{onBone?:(key:string)=>void;onLab?:()=>void;ready:boolean;atlas?:Atlas;selectedKey?:string;activeTab?:Tab;onTabChange?:(tab:Tab)=>void;region?:string;onRegionChange?:(region:string)=>void;onStructure?:(key:string)=>void;onMuscle:(name:string,keys:string[])=>void;onNerve:(nerve:Nerve)=>void;onSpine:()=>void}){
 const listRef=useRef<HTMLDivElement>(null);useEffect(()=>{if(listRef.current?.clientHeight)listRef.current.querySelector<HTMLElement>('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});},[selectedKey,activeTab,controlledRegion]);
 const [ownTab,setOwnTab]=useState<Tab>('muscles'),[ownRegion,setOwnRegion]=useState('all');
 const [toolsMenu,setToolsMenu]=useState(false);useBackLayer(toolsMenu,()=>setToolsMenu(false));
 const tab=activeTab??ownTab,region=controlledRegion??ownRegion;
 const setTab=(value:Tab)=>{setOwnTab(value);onTabChange?.(value);};
 const setRegion=(value:string)=>{setOwnRegion(value);onRegionChange?.(value);};
 const muscleList=MUSCLES.filter(m=>region==='all'||muscleRegion(m.key)===region).sort((a,b)=>a.name.localeCompare(b.name,'tr'));
 const nerveList=NERVES.filter(n=>region==='all'||n.muscles.some(k=>muscleRegion(k)===region));
 const structureList=CLINICAL_STRUCTURES.filter(x=>region==='all'||x.region===({shoulder:'Omuz',elbow:'Dirsek, önkol ve el',knee:'Diz',ankle:'Ayak bileği',hip:'Pelvis ve kalça',spine:'Omurga'} as Record<string,string>)[region]);
 const groupedStructures=['Omuz','Dirsek, önkol ve el','Omurga','Pelvis ve kalça','Diz','Ayak bileği'].map(region=>({region,groups:['Tendonlar','Bağlar','Labrum','Aponevroz','Menisküsler','Retinakulumlar','Tendon kılıfları'].map(label=>({label,items:structureList.filter(s=>s.region===region&&(s.kind.includes('kılıf')?'Tendon kılıfları':s.kind==='Retinakulum'?'Retinakulumlar':s.kind==='Bağ'?'Bağlar':s.kind==='Labrum'||s.kind==='Aponevroz'?s.kind:s.kind==='Menisküs'?'Menisküsler':'Tendonlar')===label)})).filter(g=>g.items.length)})).filter(g=>g.groups.length);
 const boneGroups=BONE_GROUPS.map(group=>({group,items:BONES.filter(b=>b.group===group&&(region==='all'||(b.regions as string[]).includes(region)))})).filter(g=>g.items.length);
 const total=tab==='bones'?boneGroups.reduce((n,g)=>n+g.items.length,0):tab==='muscles'?muscleList.length:tab==='nerves'?nerveList.length:structureList.length;
 return <section id="atlas-content" tabIndex={-1} className="study-panel glass" aria-label="Atlas yapıları">
  <div className="panel-heading"><strong>Atlas</strong><span className="quiet-count">{total} {tab==='muscles'?'kas':tab==='nerves'?'sinir':tab==='bones'?'kart':'yapı'}</span></div>
  <div className="index-tabs" aria-label="Yapı türü">{(['muscles','nerves','connective','bones'] as Tab[]).map((id,i)=><Button key={id} variant={tab===id?'default':'ghost'} aria-label={id==='connective'?'Bağ, tendon, menisküs ve destek dokuları':undefined} aria-pressed={tab===id} onClick={()=>setTab(id)}>{['Kaslar','Sinirler','Bağ / tendon','Kemikler'][i]}</Button>)}</div>
  <div className="atlas-filters">
   <label className="atlas-region"><span className="sr-only">Bölge</span><select aria-label="Atlas bölgesi" value={region} onChange={e=>setRegion(e.target.value)}>{Object.entries(STUDY_REGIONS).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
   {(onLab||region==='all'||region==='spine')&&<details className="atlas-tools" open={toolsMenu} onToggle={e=>setToolsMenu(e.currentTarget.open)}><summary>Araçlar</summary><div>{onLab&&<Button variant="ghost" onClick={onLab}><strong>Karşılaştırma</strong><small>İki kası veya tendonu yan yana incele</small></Button>}{(region==='all'||region==='spine')&&<Button variant="ghost" disabled={!ready} onClick={onSpine}><strong>Omurgayı incele</strong><small>Omurları modelde yakından gör</small></Button>}</div></details>}
  </div>
  {tab==='connective'&&<p className="edu-footnote">Tendon kuvvet iletir; bağ stabiliteye katkı sağlar. Tutunma yüzeyi tam tendon değildir.</p>}
  {!total&&<p className="education-empty">Bu bölge ve yapı türünde henüz ayrıntılı kart yok. Diğer yapı türlerini veya tüm bölgeleri seçebilirsin.</p>}
  <div ref={listRef} className="study-list">{tab==='muscles'?<>
   {Object.entries(MUSCLE_GROUPS).filter(([,g])=>region==='all'||g.keys.some(k=>muscleRegion(k)===region)).map(([key,g])=><Button variant="ghost" key={key} disabled={!ready} aria-pressed={selectedKey===key} onClick={()=>onMuscle(g.name,g.keys)}><span>{g.name}<small>Kas grubu</small></span><span aria-hidden="true">›</span></Button>)}
   {muscleList.map(m=><Button variant="ghost" key={m.key} disabled={!ready} aria-pressed={selectedKey===m.key} onClick={()=>onMuscle(m.name,[m.key])}><span>{m.name}<small>{m.tr.split(' · ')[0]}</small>{atlas&&!elementsFor(atlas,[m.key]).length&&<small className="index-coverage">3D model yok · bilgi kartı</small>}</span><span aria-hidden="true">›</span></Button>)}
  </>:tab==='nerves'?nerveList.map(n=><Button variant="ghost" key={n.id} disabled={!ready} aria-pressed={selectedKey===n.id} onClick={()=>onNerve(n)}><span>{n.name}<small>{atlas&&nerveParts(atlas,n).length?'3D · ':''}Sinir kartı · motor hedefler</small></span><span aria-hidden="true">›</span></Button>) :tab==='bones'?boneGroups.map(({group,items})=><section className="atlas-structure-group" key={group}><h3>{group}</h3>{items.map(b=><Button variant="ghost" key={b.key} disabled={!ready||!onBone} aria-pressed={selectedKey===b.key} onClick={()=>onBone?.(b.key)}><span>{b.name}<small>{b.tr}</small></span><span aria-hidden="true">›</span></Button>)}</section>):groupedStructures.map(group=><section className="atlas-structure-group" key={group.region}><h3>{group.region==='Ayak bileği'?'Ayak bileği ve ayak':group.region}</h3>{group.groups.map(kind=><div key={kind.label}><h4>{kind.label}</h4>{kind.items.map(x=><Button variant="ghost" key={x.key} disabled={!ready||!onStructure} aria-pressed={selectedKey===x.key} title={geometryLabel(x)} onClick={()=>onStructure?.(x.key)}><span>{x.name}<small>{x.modelScope==='context'?'Kas referansı · ayrı tendon yok':x.kind}</small></span><span aria-hidden="true">›</span></Button>)}</div>)}</section>)}</div>
  <p className="atlas-scope">Kas grubunu seçince üyeleri birlikte incelenir. Listeler ayrıntılı eğitim kartlarını içerir; diğer model yapıları arama ve katmanlardan incelenebilir.</p>
 </section>;
}
