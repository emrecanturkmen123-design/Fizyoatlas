import {useEffect,useRef,type ReactNode} from 'react';
import {Button} from '@/components/ui/button';
import {BONE_AREA_INFO} from './bone-area-data';
import {boneAreas} from './bone-areas';
import {boneInfo} from './bone-data';
import {boneTitle,type Bone} from './bone-index';
import {Disclosure} from './disclosure';
import {MUSCLES} from './education-data';
import {studyPagePath} from './study-page';
type OnMuscle=(name:string,keys:string[])=>void;
export const boneMuscle=(key:string)=>MUSCLES.find(m=>m.key===key)!;
function Muscles({title,hint,keys,onMuscle}:{title:string;hint:string;keys:string[];onMuscle?:OnMuscle}){
 if(!keys.length)return null;
 return <div><h4>{title}<small> · {hint}</small></h4><div className="nerve-targets">{keys.map(boneMuscle).map(m=><Button key={m.key} variant="ghost" disabled={!onMuscle} onClick={()=>onMuscle?.(m.name,[m.key])}>{m.name}<span>Kas kartı ↗</span></Button>)}</div></div>;
}
export interface AreaControls {active?:string;alone:boolean;/** Name of the bone that is painted for its group. */sample?:string;onArea:(key?:string)=>void;onAlone:(alone:boolean)=>void}
/** The painted parts of the bone: colour and name, and what the opened one does. */
function Areas({bone,controls,side,onMuscle}:{bone:Bone;controls:AreaControls;/** Side and group switches; on a phone they share one row with the view button. */side?:ReactNode;onMuscle?:OnMuscle}){
 const list=useRef<HTMLUListElement>(null),{active,alone,sample,onArea,onAlone}=controls,info=BONE_AREA_INFO[bone.key]!.areas;
 // A tap on the model opens a row that may lie outside the visible part of the card.
 useEffect(()=>{if(active)list.current?.querySelector('[aria-expanded="true"]')?.closest('li')?.scrollIntoView({block:'start'});},[active]);
 return <section className="bone-areas" aria-label="Renkli yapılar">
  {side}
  <div className="bone-areas-head"><h4>Önemli yapılar</h4><Button variant="outline" onClick={()=>onAlone(!alone)}>{alone?'Tüm modelde göster':sample?'Renkli örneği göster':'Yalnız bu kemiği göster'}</Button></div>
  <p className="edu-footnote">{sample&&<><strong>Renkli örnek: {sample}.</strong> <span className="wide-text">Gruptaki diğer kemikler buna benzer. </span></>}<span className="wide-text">Kemikte renkli bir yere ya da aşağıdaki bir ada dokun.</span>{!sample&&<span className="phone-text">Renge ya da ada dokun.</span>}</p>
  <ul ref={list}>{boneAreas(bone.key)!.areas.map(({key,color})=>{const a=info[key]!,open=key===active,id='bone-area-'+key;return <li key={key} className={open?'is-open':undefined}>
   <button type="button" aria-expanded={open} aria-controls={id} onClick={()=>onArea(open?undefined:key)}><i style={{background:color}} aria-hidden="true"/><span>{a.name}<small>{a.tr}</small></span><b aria-hidden="true">{open?'−':'+'}</b></button>
   <div id={id} hidden={!open}>{open&&<><p>{a.about}</p><dl>
    {a.muscleNote&&<div><dt>Kaslar</dt><dd>{a.muscleNote}</dd></div>}
    {a.ligaments&&<div><dt>Bağlar</dt><dd>{a.ligaments}</dd></div>}
    {a.joint&&<div><dt>Eklem</dt><dd>{a.joint}</dd></div>}
    {a.touch&&<div><dt>Elle bulma</dt><dd>{a.touch}</dd></div>}
    {a.clinical&&<div><dt>Klinik not</dt><dd>{a.clinical}</dd></div>}
   </dl>{!!a.muscles?.length&&<div className="nerve-targets">{a.muscles.map(boneMuscle).map(m=><Button key={m.key} variant="ghost" disabled={!onMuscle} onClick={()=>onMuscle?.(m.name,[m.key])}>{m.name}<span>Kas kartı ↗</span></Button>)}</div>}</>}</div>
  </li>;})}</ul>
 </section>;
}
/** One bone, or one group of small bones. `controls` holds the side and part switches of the atlas. */
export default function BoneCard({bone,controls,areas,onMuscle}:{bone:Bone;controls?:ReactNode;areas?:AreaControls;onMuscle?:OnMuscle}){
 const info=boneInfo(bone.key),count=new Set([...info.origins,...info.insertions]).size;
 return <section className="education-card bone-card" aria-label="Kemik bilgi kartı">
  <span className="edu-tag">{bone.kind} · {bone.group}</span>
  <h3 className="sr-only">{bone.name}</h3>
  {areas?<Areas bone={bone} controls={areas} side={controls} onMuscle={onMuscle}/>:controls}
  <p>{info.about}</p>
  <dl>
   <div><dt>Latince ve Türkçe adı</dt><dd>{boneTitle(bone)}</dd></div>
   {!areas&&<div><dt>Önemli noktalar</dt><dd><ul className="bone-points">{info.landmarks.map(([name,meaning])=><li key={name}><strong>{name}:</strong> {meaning}</li>)}</ul></dd></div>}
   <div><dt>Komşu kemikler ve eklemler</dt><dd><ul className="bone-points">{info.joints.map(([name,joint])=><li key={name}><strong>{name}:</strong> {joint}</li>)}</ul></dd></div>
   <div><dt>Elle bulma</dt><dd>{info.touch}</dd></div>
   <div><dt>Klinik not</dt><dd>{info.clinical}</dd></div>
  </dl>
  {count?<Disclosure title={`Tutunan kaslar (${count})`}><Muscles title="Başlayan kaslar" hint="origo" keys={info.origins} onMuscle={onMuscle}/><Muscles title="Sonlanan kaslar" hint="insertio" keys={info.insertions} onMuscle={onMuscle}/>{info.muscleNote&&<p className="edu-footnote">{info.muscleNote}</p>}</Disclosure>:<p className="clinical-note"><strong>Tutunan kaslar: </strong>{info.muscleNote}</p>}
  <a className="source-link" href={studyPagePath('kemik',bone.key)} target="_blank" rel="noreferrer">Bilgi sayfasını aç · paylaş ve yazdır ↗</a>
  <Disclosure title="Kaynaklar">{[...new Map([...(areas?BONE_AREA_INFO[bone.key]!.sources:[]),...info.sources].map(source=>[source[1],source])).values()].map(([label,url])=><a key={url} href={url} target="_blank" rel="noreferrer">{label} ↗</a>)}<p className="edu-footnote">Sağlıklı referans anatomidir; kişiye ait muayene veya tanı yerine geçmez.</p></Disclosure>
 </section>;
}
