import {useBackLayer} from './back-layers';
import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,RefreshCw} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {FLASHCARDS,CARD_DECKS,CARD_KNOWN,CARD_UNKNOWN,flashcard,type CardDeck,type Flashcard} from './flashcards';
import {INTERVALS,reviewSchedule} from './learning-review';
import type {LearningController} from './use-learning';

const SESSION=20,LEAVE_MS=520,DECKS=Object.keys(CARD_DECKS) as CardDeck[];
const HINT:Record<CardDeck,string>={muscle:'Origo, insertio, innervasyon ve aksiyonu hatırla.',nerve:'Hangi kasları uyardığını hatırla.',ligament:'Yapışma yerlerini ve görevini hatırla.'};
/** Cards due today first, then unseen cards, then the ones due soonest. A card marked
 *  "Bilemedim" comes back at the end of the same round, as a wrong answer does in the review plan. */
function round(deck:CardDeck,learning:LearningController,now=Date.now()){
 const schedule=reviewSchedule(learning.data,now,true).filter(r=>flashcard(r.questionId)?.deck===deck),seen=new Set(schedule.map(r=>r.questionId));
 const due=schedule.filter(r=>r.due).map(r=>r.questionId),fresh=FLASHCARDS.filter(c=>c.deck===deck&&!seen.has(c.id)).map(c=>c.id),later=schedule.filter(r=>!r.due).map(r=>r.questionId);
 return [...due,...fresh,...later].slice(0,SESSION);
}

/* Line drawings on the coloured side: a muscle belly, a branching nerve, crossing ligament bands. */
const MOTIF:Record<CardDeck,string[]>={
 muscle:[-7,-5.4,-4,-2.7,-1.5,-.5,.5,1.5,2.7,4,5.4,7].map(k=>`M${100+k*1.5} -10C${100+k*4} 60 ${100+k*17} 80 ${100+k*17} 140S${100+k*4} 220 ${100+k*1.5} 290`),
 nerve:['M100 -10C96 40 108 70 100 120S92 210 104 290','M101 40C120 70 150 74 168 112S186 170 206 184','M150 84C168 88 184 84 206 70','M103 78C82 104 54 104 38 140S16 190 -6 198','M54 112C36 112 18 100 -6 104','M100 124C122 150 140 156 148 190S168 250 172 290','M142 172C160 184 176 208 206 220','M97 158C78 182 66 196 60 226S44 268 40 290','M66 206C48 214 24 226 -6 236'],
 ligament:[0,1,2,3,4,5,6].flatMap(k=>[`M${-20+k*13} -10C${20+k*13} 90 ${60+k*13} 170 ${130+k*13} 290`,`M${142+k*13} -10C${110+k*13} 90 ${50+k*13} 180 ${-30+k*13} 290`]),
};
const Motif=({deck}:{deck:CardDeck})=><svg className="fc-motif" viewBox="0 0 200 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">{MOTIF[deck].map(d=><path key={d} d={d}/>)}</svg>;

function Answer({card,onFlip}:{card:Flashcard;onFlip?:()=>void}){
 return <>
  <h3>{card.name}</h3>{card.subtitle&&<p className="fc-subtitle">{card.subtitle}</p>}
  <dl>{card.fields.map(f=><div key={f.label}><dt>{f.label}</dt><dd>{f.text}</dd></div>)}</dl>
  <p className="fc-foot"><a href={card.source} target="_blank" rel="noreferrer">Kaynak ↗</a><button type="button" onClick={onFlip}><RefreshCw aria-hidden="true"/>Ön yüze dön</button></p>
 </>;
}

export default function FlashcardDeck({learning}:{learning:LearningController}){
 const [deck,setDeck]=useState<CardDeck>('muscle'),[queue,setQueue]=useState<string[]|null>(null),[index,setIndex]=useState(0),[back,setBack]=useState(false),[turned,setTurned]=useState(false),[known,setKnown]=useState<string[]>([]),[missed,setMissed]=useState<string[]>([]),[results,setResults]=useState<boolean[]>([]),[leaving,setLeaving]=useState<{card:Flashcard;ok:boolean;turn:number}|null>(null);
 const heading=useRef<HTMLHeadingElement>(null),front=useRef<HTMLButtonElement>(null),answer=useRef<HTMLDivElement>(null),rating=useRef(false);
 const {counts,steps,studied}=useMemo(()=>{
  const schedule=reviewSchedule(learning.data,Date.now(),true).filter(r=>flashcard(r.questionId));
  return {studied:schedule.length,steps:[0,...INTERVALS].map(days=>({days,cards:schedule.filter(r=>r.days===days).length})),
   counts:Object.fromEntries(DECKS.map(d=>{const mine=schedule.filter(r=>flashcard(r.questionId)?.deck===d);return [d,{total:FLASHCARDS.filter(c=>c.deck===d).length,seen:mine.length,due:mine.filter(r=>r.due).length}];})) as Record<CardDeck,{total:number;seen:number;due:number}>};
 },[learning.data]);
 const card=queue?flashcard(queue[index]):undefined,busy=learning.pending||!learning.canWork,view=!queue?'decks':card?'card':'done';
 useBackLayer(!!queue,()=>setQueue(null));
 function start(d=deck){setDeck(d);setQueue(round(d,learning));setIndex(0);setBack(false);setTurned(false);setKnown([]);setMissed([]);setResults([]);setLeaving(null);}
 function flip(){setBack(b=>!b);setTurned(true);}
 async function rate(ok:boolean){if(!card||!queue||busy||rating.current)return;rating.current=true;
  try{if(!await learning.answer(card.id,ok?CARD_KNOWN:CARD_UNKNOWN))return;}finally{rating.current=false;}
  if(ok)setKnown(k=>[...new Set([...k,card.id])]);else{setMissed(m=>[...new Set([...m,card.id])]);setQueue([...queue,card.id]);}
  setResults(r=>[...r,ok]);setLeaving({card,ok,turn:index});setIndex(i=>i+1);setBack(false);setTurned(false);}
 useEffect(()=>{if(!leaving)return;const timer=setTimeout(()=>setLeaving(null),LEAVE_MS);return()=>clearTimeout(timer);},[leaving]);
 // Focus follows the card, so a screen reader reads each side and the keys keep working.
 useLayoutEffect(()=>{(view!=='card'?heading.current:back?answer.current:front.current)?.focus({preventScroll:true});},[view,index,back]);
 const keys=useRef<(e:KeyboardEvent)=>void>(()=>{});
 keys.current=e=>{
  if(view!=='card'||e.defaultPrevented||e.repeat||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
  const target=e.target instanceof Element?e.target:null;
  if(target?.closest('input,textarea,select,[contenteditable=true],[role=dialog]')||document.querySelector('[role=dialog]'))return;
  if(e.key===' '){if(target?.closest('button,a'))return;e.preventDefault();flip();}
  else if(back&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();void rate(e.key==='ArrowRight');}
 };
 useEffect(()=>{const listen=(e:KeyboardEvent)=>keys.current(e);window.addEventListener('keydown',listen);return()=>window.removeEventListener('keydown',listen);},[]);

 if(queue&&card)return <section key="card" className="practice-menu fc-page fc-study" data-deck={card.deck} aria-label="Bilgi kartları">
  <div className="fc-bar">
   <Button variant="ghost" onClick={()=>setQueue(null)}><ArrowLeft aria-hidden="true"/>Desteyi kapat</Button>
   <p><strong>{CARD_DECKS[card.deck]}</strong> <span>Kart {index+1} / {queue.length}</span></p>
  </div>
  <div className="fc-round" role="img" aria-label={`${known.length} bildim, ${missed.length} bilemedim`}>{queue.map((_,i)=><i key={i} data-result={i<results.length?results[i]?'known':'missed':i===index?'now':undefined}/>)}</div>
  <div className="fc-stage" data-left={Math.min(2,queue.length-index-1)}>
   <div className="fc-card" key={index} data-turn={turned?back?'back':'front':undefined}>
    <div className="fc-inner" data-flipped={back||undefined}>
     <button ref={front} type="button" className="fc-face fc-front" inert={back} onClick={flip}>
      <Motif deck={card.deck}/>
      <span className="fc-name">{card.name}</span>{card.subtitle&&<span className="fc-subtitle">{card.subtitle}</span>}
      <span className="fc-hint">{HINT[card.deck]}</span>
      <span className="fc-turn"><RefreshCw aria-hidden="true"/>Kartı çevir</span>
     </button>
     <div ref={answer} className="fc-face fc-back" tabIndex={-1} role="group" aria-label={`${card.name}, arka yüz`} inert={!back}><Answer card={card} onFlip={flip}/></div>
    </div>
   </div>
   {leaving&&<div className="fc-leaving" key={'leaving'+leaving.turn} data-ok={leaving.ok} aria-hidden="true" inert><div className="fc-face fc-back"><Answer card={leaving.card}/></div></div>}
  </div>
  <div className="fc-actions">
   {back?<><Button variant="outline" disabled={busy} onClick={()=>void rate(false)}><ArrowLeft aria-hidden="true"/>{CARD_UNKNOWN}</Button><Button disabled={busy} onClick={()=>void rate(true)}>{CARD_KNOWN}<ArrowRight aria-hidden="true"/></Button></>
   :<p>Aklından söyle, sonra kartı çevir.</p>}
  </div>
  <p className="fc-keys"><kbd>Boşluk</kbd> kartı çevirir. Arka yüzde <kbd>←</kbd> bilemedim, <kbd>→</kbd> bildim.</p>
  {learning.error&&learning.retryPending&&<div className="fc-error" role="alert"><p>{learning.error}</p><Button variant="outline" disabled={learning.pending} onClick={()=>void learning.retry()}>Kaydı yeniden dene</Button></div>}
 </section>;

 if(queue)return <section key="done" className="practice-menu fc-page fc-done" data-deck={deck} aria-label="Bilgi kartları">
  <h2 ref={heading} tabIndex={-1}>{queue.length?'Tur bitti':'Bu destede çalışılacak kart yok'}</h2>
  {queue.length>0&&<p role="status">{known.length} kartı bildin{missed.length?`, ${missed.length} kartı ilk denemede bilemedin. Bilemediklerin tekrar listende.`:'.'}</p>}
  {missed.length>0&&<ul aria-label="İlk denemede bilemediğin kartlar">{missed.map(id=><li key={id}>{flashcard(id)?.name}</li>)}</ul>}
  <div className="fc-actions"><Button disabled={busy} onClick={()=>start()}>Yeni tur</Button><Button variant="outline" onClick={()=>setQueue(null)}>Desteleri göster</Button></div>
 </section>;

 const most=Math.max(1,...steps.map(s=>s.cards));
 return <section key="decks" className="practice-menu fc-page fc-home" aria-label="Bilgi kartları">
  <div className="fc-intro">
   <h2 ref={heading} tabIndex={-1}>Bilgi kartları</h2>
   <p>Ön yüzde adı gör, aklından söyle, sonra kartı çevir. Bilemediklerin hemen, bildiklerin 1, 3, 7, 14 ve 30 gün sonra yeniden gelir.</p>
   {!learning.canWork&&!learning.loading&&<p role="alert">{learning.error||'Kayıtlar yüklenemedi.'}</p>}
  </div>
  <ul className="fc-decks" aria-label="Desteler">{DECKS.map(d=>{const x=counts[d];return <li key={d} data-deck={d}>
   {/* The pile is as thick as the deck: one edge for about ten cards. */}
   {Array.from({length:Math.ceil(x.total/10)},(_,i)=><i key={i} className="fc-edge" style={{'--n':i+1} as React.CSSProperties} aria-hidden="true"/>)}
   <button type="button" className="fc-pile" disabled={busy} onClick={()=>start(d)}>
    <Motif deck={d}/>
    <strong>{CARD_DECKS[d]}</strong>
    <span>{x.total} kart</span>
    <span>{x.seen?`${x.seen} çalışıldı`:'Henüz çalışılmadı'}{x.due?`, bugün ${x.due} tekrar`:''}</span>
    <span className="fc-turn">{x.due?'Tekrar et':'Çalış'}</span>
   </button></li>;})}</ul>
  <div className="fc-more">
   {studied>0&&<div className="fc-plan"><h3>Tekrar planındaki {studied} kart</h3>
    <ol>{steps.map(s=><li key={s.days}><b>{s.cards||''}</b><i style={{height:s.cards?6+Math.round(s.cards/most*50):2}} data-empty={!s.cards||undefined}/><span>{s.days?`${s.days} gün`:'Hemen'}</span></li>)}</ol></div>}
   <p className="fc-note">Kartlar atlastaki kas, sinir ve bağ kartlarının metninden oluşur. Sonuçlar sorularla aynı tekrar planına yazılır.</p>
  </div>
 </section>;
}
