import {useState} from 'react';
import {Button} from '@/components/ui/button';
import {signInLabel,signInUrl} from './auth-link';
import {useLogin} from './session-probe';
import {guestRecords,importGuestRecords,settleGuestRecords} from './guest-import';

/** Colours, border and logo follow Google's sign-in button rules; keep the logo unchanged. */
function GoogleLogo(){return <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>;}

// Inline, so the colour themes do not repaint them.
const GOOGLE_COLORS={background:'#ffffff',color:'#1f1f1f',border:'1px solid #747775'};

/** Shown to guests, and only while the server has a working sign-in. */
export function SignInCard(){
 const login=useLogin();if(!login)return null;
 return <section className="study-backup account-access">
  <h3>Kayıtlarına her cihazdan ulaş</h3>
  <p>Giriş yapmak isteğe bağlıdır. Giriş yaparsan favorilerin, yanıtların, defterin ve ilerlemen hesabında saklanır. Bu tarayıcıdaki kayıtların silinmez; onları hesabına eklemeyi sonra seçebilirsin.</p>
  <a className={login==='google'?'google-sign-in':'sign-in-link'} style={login==='google'?GOOGLE_COLORS:undefined} href={signInUrl('/#calismalarim')} target="_top">{login==='google'&&<GoogleLogo/>}{signInLabel(login)}</a>
  <p className="edu-footnote"><a href="/gizlilik/" target="_blank" rel="noreferrer">Hangi bilgiler saklanır? ↗</a></p>
 </section>;
}

/** Offers the records made before signing in. Never automatic: on a shared computer they may be someone else's. */
export function GuestImportCard(){
 const [records,setRecords]=useState(()=>guestRecords()),[busy,setBusy]=useState(false),[error,setError]=useState(''),[kept,setKept]=useState<number|null>(null);
 if(!records)return null;
 async function add(){
  setBusy(true);setError('');
  try{const n=await importGuestRecords(records!);settleGuestRecords(records!);setKept(n);}
  catch(e){setError(e instanceof TypeError?'Bağlantı kurulamadı. Yeniden deneyebilirsin.':(e as Error).message);}finally{setBusy(false);}
 }
 const {learning,cases,quizzes}=records,parts=[learning?.favorites.length&&`${learning.favorites.length} favori`,learning?.answers.length&&`${learning.answers.length} soru yanıtı`,cases.length&&`${cases.length} vaka ilerlemesi`,quizzes.length&&`${quizzes.length} test`].filter(Boolean).join(', ');
 return <section className="study-backup account-access" aria-live="polite">
  {kept!==null?<><h3>Kayıtların hesabına eklendi</h3><p>{kept>0&&`${kept} vaka ya da test hesabında zaten vardı; hesabındaki kayıt korundu. `}Görmek için sayfayı yenile.</p><Button onClick={()=>location.reload()}>Sayfayı yenile</Button></>
  :<><h3>Giriş yapmadan önceki çalışman duruyor</h3><p>{parts?`Bu tarayıcıda ${parts} var. `:'Bu tarayıcıda çalışma kayıtların var. '}Sana aitse hesabına ekle. Tarayıcıdaki kopya silinmez. Yarım kalan ders taslağını dersin içinden ekleyebilirsin.</p>
   {error&&<p role="alert">{error}</p>}
   <div className="learning-options"><Button disabled={busy} onClick={()=>void add()}>{busy?'Ekleniyor…':'Hesabıma ekle'}</Button><Button variant="outline" disabled={busy} onClick={()=>{settleGuestRecords(records);setRecords(null);}}>Gerek yok</Button></div></>}
 </section>;
}

/** Account edits that could not be sent yet are kept in this tab under these keys. */
const pendingKeys=()=>{try{return Array.from({length:sessionStorage.length},(_,i)=>sessionStorage.key(i)!).filter(k=>k.endsWith(':pending-account'));}catch{return [];}};
export function forgetPendingEdits(){for(const key of pendingKeys())try{sessionStorage.removeItem(key);}catch{}}

export function SignOutButton({disabled=false}:{disabled?:boolean}){
 const login=useLogin(),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[warned,setWarned]=useState(false);
 if(login!=='google')return null;
 async function leave(){
  if(pendingKeys().length&&!warned){setWarned(true);setMessage('Hesabına henüz kaydedilmemiş ders değişikliğin var. Çıkarsan silinir.');return;}
  setBusy(true);setMessage('');
  try{const r=await fetch('/api/account/logout',{method:'PUT',headers:{'Content-Type':'application/json'},body:'{}'});if(!r.ok)throw Error();forgetPendingEdits();location.reload();}
  catch{setMessage('Çıkış yapılamadı. Bağlantını kontrol edip yeniden dene.');setBusy(false);}
 }
 return <>{message&&<p role="alert">{message}</p>}<Button variant="outline" disabled={disabled||busy} onClick={()=>void leave()}>{busy?'Çıkılıyor…':warned?'Yine de çıkış yap':'Çıkış yap'}</Button></>;
}
