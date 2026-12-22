import {BookOpen,ClipboardCheck,Layers,Crosshair,PersonStanding,Stethoscope,Timer} from 'lucide-react';
import {ClinicalLink} from './clinical-navigation';
import {CASE_JOURNEYS} from './case-journeys';
import {FLASHCARDS} from './flashcards';
import {Button} from '@/components/ui/button';
const DAILY_INTRO='Farklı konulardan karışık sorular';
export default function PracticeMenu({ready,onOpen,daily,cardsDue=0}:{cardsDue?:number;daily?:{label:string;disabled:boolean;onOpen:()=>void;done?:number;total?:number};ready:boolean;onOpen:(mode:'quiz'|'exam'|'cases'|'learning'|'flashcards')=>void}){
 const total=daily?.total??10,done=Math.min(total,daily?.done??0);
 const action=!daily||done===0?'Teste başla':done<total?'Kaldığın yerden devam et':'Sonuçları gör';
 return <section className="practice-menu practice-page" aria-label="Kendini sına">
  <div className="panel-heading sr-only"><strong>Kendini sına</strong></div>
  {daily&&<div className="practice-day">
   <h2>Bugün 10 soru</h2>
   <p>{DAILY_INTRO}. Tekrar zamanı gelenler önce sorulur.</p>
   {daily.label!==DAILY_INTRO&&<p className="practice-day-status">{daily.label}</p>}
   <div className="practice-pips" role="img" aria-label={`${done} / ${total} soru çözüldü`}>{Array.from({length:total},(_,i)=><i key={i} data-done={i<done?'':undefined}/>)}</div>
   <Button className="daily-entry" disabled={!ready||daily.disabled} onClick={daily.onOpen}>{action}</Button>
  </div>}
  <div className="practice-more">
   <h2>{daily?'Başka bir çalışma seç':'Bir çalışma biçimi seç'}</h2>
   <div className="lesson-links">
    <Button variant="ghost" disabled={!ready} onClick={()=>onOpen('flashcards')}><Layers aria-hidden="true"/><span><strong>Bilgi kartları</strong><span>{FLASHCARDS.length} kart · {cardsDue?`bugün ${cardsDue} tekrar`:'adı gör, hatırla, kartı çevir'}</span></span></Button>
    <ClinicalLink route={{lesson:'osce'}}><Crosshair aria-hidden="true"/><span><strong>Uygulama sınavı</strong><span>Modelde bul, manevrayı seç ve bulguyu yorumla</span></span></ClinicalLink>
    <ClinicalLink route={{lesson:'neuro-exam'}}><Stethoscope aria-hidden="true"/><span><strong>Nörolojik uygulama</strong><span>Kas seçimi, innervasyon ve hareket</span></span></ClinicalLink>
    {([{id:'quiz',title:'Anatomi testi',text:'Konu ve bölge seç · 10 veya 20 soru',Icon:PersonStanding},{id:'exam',title:'Süreli sınav',text:'10, 20 veya 40 soru · geri sayım · konu bazında sonuç',Icon:Timer},{id:'cases',title:'Klinik vakalar',text:`${CASE_JOURNEYS.length} bilindik vaka · adım adım klinik karar`,Icon:BookOpen},{id:'learning',title:'Çalışmalarım',text:'Konu takibi, favoriler ve tekrar planı',Icon:ClipboardCheck}] as const).map(x=><Button key={x.id} variant="ghost" disabled={!ready} onClick={()=>onOpen(x.id)}><x.Icon aria-hidden="true"/><span><strong>{x.title}</strong><span>{x.text}</span></span></Button>)}
   </div>
  </div>
 </section>;
}
