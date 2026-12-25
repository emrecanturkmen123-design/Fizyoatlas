import {useBackLayer} from './back-layers';
import {useLogin} from './session-probe';
import {forgetPendingEdits} from './account-access';
import {forgetGuestImport} from './guest-import';
import {useState} from 'react';
import {Button} from '@/components/ui/button';
import {AlertDialog,AlertDialogContent,AlertDialogTitle,AlertDialogDescription,AlertDialogFooter,AlertDialogCancel} from '@/components/ui/alert-dialog';

/** Only for signed-in students; guests keep their records in this browser (StudyBackupPanel). */
export default function AccountData({disabled=false}:{disabled?:boolean}){
 const google=useLogin()==='google',[open,setOpen]=useState(false),[busy,setBusy]=useState(false),[deleted,setDeleted]=useState(false),[status,setStatus]=useState(''),[error,setError]=useState('');
 async function download(){
  setBusy(true);setStatus('');
  try{
   const r=await fetch('/api/account/export',{cache:'no-store'});if(!r.ok)throw Error();
   const url=URL.createObjectURL(await r.blob()),link=document.createElement('a');
   link.href=url;link.download='fizyo-atlas-hesap-verilerim.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
   setStatus('Hesap verilerin indirildi.');
  }catch{setStatus('Hesap verilerin indirilemedi. Biraz sonra yeniden dene.');}finally{setBusy(false);}
 }
 async function remove(){
  setBusy(true);setError('');
  try{
   const r=await fetch('/api/account/delete',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({confirm:true})});if(!r.ok)throw Error();
   // Unsent account edits would otherwise be offered again after the reload.
   forgetPendingEdits();forgetGuestImport();
   setDeleted(true);
  }catch{setError('Hesap verilerin silinemedi; hiçbir kayıt değişmedi. Biraz sonra yeniden dene.');}finally{setBusy(false);}
 }
 useBackLayer(open,()=>{if(!busy&&!deleted)setOpen(false);});
 return <section className="study-backup">
  <h3>Hesap verilerin</h3>
  <p>Favorilerini, yanıtlarını, testlerini, defterini, vaka ve ders ilerlemeni dosya olarak indir ya da hesabından sil. <a href="/gizlilik/" target="_blank" rel="noreferrer">Gizlilik ↗</a></p>
  <Button variant="outline" disabled={busy||disabled} onClick={()=>void download()}>Verilerimi indir</Button>
  <Button variant="outline" disabled={busy||disabled} onClick={()=>{setError('');setOpen(true);}}>Verilerimi sil</Button>
  {status&&<p role="status">{status}</p>}
  <AlertDialog open={open} onOpenChange={next=>{if(!busy&&!deleted)setOpen(next);}}>
   <AlertDialogContent className="learning-reset-dialog">
    {/* The page still holds the old records in memory, so the only way on after deletion is a reload. */}
    {deleted?<><AlertDialogTitle>Hesap verilerin silindi</AlertDialogTitle><AlertDialogDescription>{google&&'Hesabın sitemizden kaldırıldı ve tüm cihazlarda çıkış yapıldı. '}Devam etmek için sayfayı yenile.</AlertDialogDescription><AlertDialogFooter><Button onClick={()=>location.reload()}>Sayfayı yenile</Button></AlertDialogFooter></>
    :<><AlertDialogTitle>Hesabındaki tüm veriler silinsin mi?</AlertDialogTitle>
    <AlertDialogDescription>Favoriler, yanıtlar, test oturumları, defter notları, vaka ve ders ilerlemesi hesabından silinecek. Bu işlem geri alınamaz; saklamak istersen önce verilerini indir. Fizyo Atlas başka bir sekmede ya da cihazda açıksa önce onu kapat. Yalnız bu tarayıcıda duran taslaklar silinmez.{google&&' Tüm cihazlarda çıkış yapılır. Google hesabın etkilenmez.'}</AlertDialogDescription>
    {error&&<p role="alert">{error}</p>}
    <AlertDialogFooter><AlertDialogCancel disabled={busy}>Vazgeç</AlertDialogCancel><Button variant="destructive" disabled={busy} onClick={()=>void remove()}>{busy?'Siliniyor…':'Evet, hepsini sil'}</Button></AlertDialogFooter></>}
   </AlertDialogContent>
  </AlertDialog>
 </section>;
}
