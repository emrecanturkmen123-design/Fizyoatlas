import {useEffect,useState} from 'react';
import {Dialog,DialogContent,DialogDescription,DialogTitle} from '@/components/ui/dialog';
import {Button} from '@/components/ui/button';
// Shown once per browser (the key is written when it opens); the ⓘ menu reopens it.
export const TOUR_KEY='fizyoatlas.tur.v1';
const TABS:[string,string][]=[['Atlas','Kas, kemik, sinir ve bağları modelde bul, kartını oku.'],['Hareketler','Bir eklemin hareketini izle.'],['Klinik','Testler, nöroloji ve ölçüm.'],['Öğren','Bölge modüllerinde sırayla çalış.'],['Kendini sına','Sorular, bilgi kartları, vakalar ve tekrar planı.']];
const STEPS=[
 {title:'Beş sekme, beş iş',text:'Üstteki sekmelerin her biri ayrı bir iş yapar.'},
 {title:'Bugün 10 soru',text:'Kendini sına sekmesi her gün farklı konulardan 10 karışık soru hazırlar; tekrar zamanı gelenler önce sorulur. Sekmenin yanındaki sayı, bugün kalan soruları gösterir.'},
 {title:'Modelde dokun',text:'Atlas’ta modeldeki bir kasa dokun, kartı açılsın. Sürükleyerek döndür; iki parmakla ya da fare tekerleğiyle yakınlaştır.'}
];
// Yalnız ana sayfaya (boş adres ya da #atlas) ilk kez gelene gösterilir; derin bağlantıyla gelene gösterilmez ve "görüldü" yazılmaz.
export function isHomeHash(hash:string){return hash===''||hash==='#'||hash==='#atlas';}
export function tourSeen(){try{return localStorage.getItem(TOUR_KEY)!==null;}catch{return true;}}
export function markTourSeen(){try{localStorage.setItem(TOUR_KEY,'1');}catch{/* It may show again next visit. */}}
export default function FirstVisitTour({open,onOpenChange}:{open:boolean;onOpenChange:(open:boolean)=>void}){
 const [step,setStep]=useState(0);
 useEffect(()=>{if(isHomeHash(window.location.hash)&&!tourSeen()){markTourSeen();onOpenChange(true);}},[]);// eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{if(open)setStep(0);},[open]);
 const s=STEPS[step]!,last=step===STEPS.length-1;
 return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent showCloseButton={false} className="tour-card">
  <div className="eyebrow">TANITIM · {step+1} / {STEPS.length}</div>
  <DialogTitle className="structure-title">{s.title}</DialogTitle>
  <DialogDescription>{s.text}</DialogDescription>
  {step===0&&<dl className="tour-tabs">{TABS.map(([name,text])=><div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}</dl>}
  {last&&<p className="tour-hint">Bu tanıtımı sağ üstteki ⓘ menüsünden yeniden açabilirsin.</p>}
  <div className="tour-actions">
   <div className="tour-dots" aria-hidden="true">{STEPS.map((_,i)=><i key={i} data-on={i===step?'':undefined}/>)}</div>
   {!last&&<Button variant="ghost" onClick={()=>onOpenChange(false)}>Geç</Button>}
   {step>0&&<Button variant="outline" onClick={()=>setStep(step-1)}>Geri</Button>}
   <Button onClick={()=>last?onOpenChange(false):setStep(step+1)}>{last?'Başla':'İleri'}</Button>
  </div>
 </DialogContent></Dialog>;
}
