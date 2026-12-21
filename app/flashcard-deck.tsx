import {useMemo,useState} from 'react';
import {Button} from '@/components/ui/button';
import {FLASHCARDS,CARD_DECKS,CARD_KNOWN,CARD_UNKNOWN,flashcard,type CardDeck} from './flashcards';
import {reviewSchedule} from './learning-review';
import type {LearningController} from './use-learning';

const SESSION=20;
/** Cards due today first, then unseen cards, then the ones due soonest. A card marked
 *  "Bilemedim" comes back at the end of the same round, as a wrong answer does in the review plan. */
function round(deck:CardDeck,learning:LearningController,now=Date.now()){
 const schedule=reviewSchedule(learning.data,now,true).filter(r=>flashcard(r.questionId)?.deck===deck),seen=new Set(schedule.map(r=>r.questionId));
 const due=schedule.filter(r=>r.due).map(r=>r.questionId),fresh=FLASHCARDS.filter(c=>c.deck===deck&&!seen.has(c.id)).map(c=>c.id),later=schedule.filter(r=>!r.due).map(r=>r.questionId);
 return [...due,...fresh,...later].slice(0,SESSION);
}
export default function FlashcardDeck({learning}:{learning:LearningController}){
 const [deck,setDeck]=useState<CardDeck>('muscle'),[queue,setQueue]=useState<string[]|null>(null),[index,setIndex]=useState(0),[back,setBack]=useState(false),[known,setKnown]=useState<string[]>([]),[missed,setMissed]=useState<string[]>([]);
 const counts=useMemo(()=>{const schedule=reviewSchedule(learning.data,Date.now(),true);return Object.fromEntries((Object.keys(CARD_DECKS) as CardDeck[]).map(d=>{const mine=schedule.filter(r=>flashcard(r.questionId)?.deck===d);return [d,{total:FLASHCARDS.filter(c=>c.deck===d).length,seen:mine.length,due:mine.filter(r=>r.due).length}];})) as Record<CardDeck,{total:number;seen:number;due:number}>;},[learning.data]);
 const card=queue?flashcard(queue[index]):undefined,busy=learning.pending||!learning.canWork;
 function start(d=deck){setDeck(d);setQueue(round(d,learning));setIndex(0);setBack(false);setKnown([]);setMissed([]);requestAnimationFrame(()=>document.getElementById('flashcards-title')?.scrollIntoView({block:'nearest'}));}
 async function rate(ok:boolean){if(!card||!queue||busy)return;if(!await learning.answer(card.id,ok?CARD_KNOWN:CARD_UNKNOWN))return;
  if(ok)setKnown(k=>[...new Set([...k,card.id])]);else{setMissed(m=>[...new Set([...m,card.id])]);setQueue([...queue,card.id]);}
  setIndex(i=>i+1);setBack(false);}
 return <div className="hub-progress">
  <section className="practice-more" aria-labelledby="flashcards-title">
   <h2 id="flashcards-title">Ezber kartları</h2>
   {!queue?<>
    <p>Ön yüzde adı gör, aklından söyle, sonra kartı çevir. Bilemediklerin hemen, bildiklerin 1, 3, 7, 14 ve 30 gün sonra yeniden gelir.</p>
    {!learning.canWork&&!learning.loading&&<p role="alert">{learning.error||'Kayıtlar yüklenemedi.'}</p>}
    <p className="edu-footnote">Kartlar atlastaki kas, sinir ve bağ kartlarının metninden oluşur. Sonuçlar sorularla aynı tekrar planına yazılır.</p>
   </>:card?<>
    <p className="edu-footnote">Kart {Math.min(index+1,queue.length)} / {queue.length} · {CARD_DECKS[card.deck]} · {known.length} bildim · {missed.length} bilemedim</p>
    <div aria-live="polite">
     <h4><strong>{card.name}</strong></h4>{card.subtitle&&<p className="edu-footnote">{card.subtitle}</p>}
     {back?<>{card.fields.map(f=><p key={f.label}><strong>{f.label}:</strong> {f.text}</p>)}<a href={card.source} target="_blank" rel="noreferrer">Kaynak ↗</a></>:<p className="edu-footnote">{card.deck==='muscle'?'Origo, insertio, innervasyon ve aksiyonu hatırla.':card.deck==='nerve'?'Hangi kasları uyardığını hatırla.':'Yapışma yerlerini ve görevini hatırla.'}</p>}
    </div>
    <div className="learning-options">{!back?<Button onClick={()=>setBack(true)}>Kartı çevir</Button>:<><Button disabled={busy} onClick={()=>void rate(true)}>{CARD_KNOWN}</Button><Button variant="outline" disabled={busy} onClick={()=>void rate(false)}>{CARD_UNKNOWN}</Button></>}<Button variant="ghost" onClick={()=>setQueue(null)}>Desteyi kapat</Button></div>
    {learning.error&&learning.retryPending&&<div role="alert"><p>{learning.error}</p><Button variant="outline" disabled={learning.pending} onClick={()=>void learning.retry()}>Kaydı yeniden dene</Button></div>}
   </>:<>
    <p role="status">{queue.length?`Tur bitti: ${known.length} kartı bildin${missed.length?`, ${missed.length} kartı ilk denemede bilemedin. Bilemediklerin tekrar listende.`:'.'}`:'Bu destede çalışılacak kart yok.'}</p>
    <div className="learning-options"><Button onClick={()=>start()}>Yeni tur</Button><Button variant="outline" onClick={()=>setQueue(null)}>Desteleri göster</Button></div>
   </>}
  </section>
  <section aria-label="Desteler"><div className="hub-topic-list">{(Object.keys(CARD_DECKS) as CardDeck[]).map(d=>{const x=counts[d];return <div className="hub-topic" key={d}><div><strong>{CARD_DECKS[d]}</strong><span>{x.total} kart · {x.seen?`${x.seen} çalışıldı`:'henüz çalışılmadı'}{x.due?` · bugün ${x.due} tekrar`:''}</span></div><Button variant={queue&&d===deck?'default':'outline'} disabled={busy} aria-label={`${CARD_DECKS[d]} kartlarını çalış`} onClick={()=>start(d)}>{x.due?'Tekrar et':'Çalış'}</Button></div>;})}</div></section>
 </div>;
}
