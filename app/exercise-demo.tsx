import {useEffect,useState} from 'react';
import {Button} from '@/components/ui/button';
import {Disclosure} from './disclosure';
import {usePlayback} from './use-playback';
import {CASE_EXERCISES,type Exercise} from './case-exercises';
import {ExerciseFigure,type Phase} from './exercise-figure';
export default function ExerciseDemo({caseId,onMotion}:{caseId:string;onMotion?:(exercise:Exercise,t:number)=>void}){
 const ex=CASE_EXERCISES[caseId];const [phase,setPhase]=useState<Phase>(0),[playing,setPlaying]=useState(false),[model,setModel]=useState(false),[time,setTime]=useState(0);
 useEffect(()=>{setPhase(0);setPlaying(false);setTime(0);setModel(false);},[caseId]);
 usePlayback(playing,20,delta=>setTime(v=>Math.min(v+delta,100)));
 useEffect(()=>{if(time===100)setPlaying(false);if(playing)setPhase(time<20?0:time<60?1:2);},[time,playing]);
 const t=playing||time>0?(time<20?0:time<60?(time-20)/40:(100-time)/40):phase===1?1:0;
 useEffect(()=>{if(model&&ex)onMotion?.(ex,t);},[model,t,ex]);
 if(!ex)return null;
 function step(i:Phase){setPlaying(false);setTime(0);setPhase(i);}
 return <section className="exercise-demo" aria-label="Egzersiz gösterimi"><p className="study-scope">Egzersiz örneği · hareket öğretimi</p><h3>{ex.title}</h3><div className="exercise-visual"><ExerciseFigure exercise={ex} t={t} phase={phase}/><span>Hareket şeması · ölçüm değildir</span></div><div className="exercise-steps" aria-label="Egzersiz aşamaları">{(['Hazırlık','Hareket','Dönüş'] as const).map((x,n)=>{const i=n as Phase;return <Button key={x} variant={phase===i?'default':'outline'} aria-pressed={phase===i} onClick={()=>step(i)}>{i+1}. {x}</Button>;})}</div><p role="status">{ex.steps[phase]}</p><div className="learning-options"><Button variant="outline" onClick={()=>{if(playing)setPlaying(false);else{setTime(0);setPhase(0);setPlaying(true);}}}>{playing?'Duraklat':'Bir tekrar oynat'}</Button><Button variant="ghost" onClick={()=>step(0)}>Başa dön</Button>{ex.motion&&onMotion&&<Button variant="outline" aria-pressed={model} onClick={()=>{setModel(true);onMotion(ex,t);}}>Hareket bileşenini 3D göster</Button>}</div><p className="practice-note">{ex.note}</p><Disclosure title="Kalite, kolaylaştırma ve ilerleme"><p><strong>Kontrol:</strong> {ex.quality}</p><p><strong>Kolaylaştır:</strong> {ex.regress}</p><p><strong>İlerlet:</strong> {ex.progress}</p><p>Doz ve uygunluk kişinin muayenesi, semptom yanıtı ve varsa cerrahi kısıtlamalara göre belirlenir.</p><a href={ex.source} target="_blank" rel="noreferrer">Egzersiz / rehabilitasyon kaynağı ↗</a></Disclosure></section>;
}
