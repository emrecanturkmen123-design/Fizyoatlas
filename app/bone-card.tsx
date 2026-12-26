import type {ReactNode} from 'react';
import {Button} from '@/components/ui/button';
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
/** One bone, or one group of small bones. `controls` holds the side and part switches of the atlas. */
export default function BoneCard({bone,controls,onMuscle}:{bone:Bone;controls?:ReactNode;onMuscle?:OnMuscle}){
 const info=boneInfo(bone.key),count=new Set([...info.origins,...info.insertions]).size;
 return <section className="education-card bone-card" aria-label="Kemik bilgi kartı">
  <span className="edu-tag">{bone.kind} · {bone.group}</span>
  <h3 className="sr-only">{bone.name}</h3>
  {controls}
  <p>{info.about}</p>
  <dl>
   <div><dt>Latince ve Türkçe adı</dt><dd>{boneTitle(bone)}</dd></div>
   <div><dt>Önemli noktalar</dt><dd><ul className="bone-points">{info.landmarks.map(([name,meaning])=><li key={name}><strong>{name}:</strong> {meaning}</li>)}</ul></dd></div>
   <div><dt>Komşu kemikler ve eklemler</dt><dd><ul className="bone-points">{info.joints.map(([name,joint])=><li key={name}><strong>{name}:</strong> {joint}</li>)}</ul></dd></div>
   <div><dt>Elle bulma</dt><dd>{info.touch}</dd></div>
   <div><dt>Klinik not</dt><dd>{info.clinical}</dd></div>
  </dl>
  {count?<Disclosure title={`Tutunan kaslar (${count})`}><Muscles title="Başlayan kaslar" hint="origo" keys={info.origins} onMuscle={onMuscle}/><Muscles title="Sonlanan kaslar" hint="insertio" keys={info.insertions} onMuscle={onMuscle}/>{info.muscleNote&&<p className="edu-footnote">{info.muscleNote}</p>}</Disclosure>:<p className="clinical-note"><strong>Tutunan kaslar: </strong>{info.muscleNote}</p>}
  <a className="source-link" href={studyPagePath('kemik',bone.key)} target="_blank" rel="noreferrer">Bilgi sayfasını aç · paylaş ve yazdır ↗</a>
  <Disclosure title="Kaynaklar">{info.sources.map(([label,url])=><a key={url} href={url} target="_blank" rel="noreferrer">{label} ↗</a>)}<p className="edu-footnote">Sağlıklı referans anatomidir; kişiye ait muayene veya tanı yerine geçmez.</p></Disclosure>
 </section>;
}
