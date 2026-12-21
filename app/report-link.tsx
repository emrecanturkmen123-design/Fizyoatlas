// "Yanlış bilgi bildir": opens a prefilled GitHub issue (the repository is public).
// Nothing is sent from here and no personal address is stored: the reader decides what to write.
export const ISSUES_URL='https://github.com/emrecanturkmen123-design/Fizyoatlas/issues/new';
const clip=(text:string,max:number)=>{const one=text.replace(/\s+/g,' ').trim();return one.length>max?one.slice(0,max-1).trimEnd()+'…':one;};
export function reportUrl(kind:string,topic:string,page=typeof location==='undefined'?'':location.href){
 const body=['> Bu kayıt herkese açıktır; kişisel bilgi yazma.','',`**Nerede:** ${kind} · ${clip(topic,160)}`,page?`**Sayfa:** ${page}`:'','','**Hangi bilgi yanlış veya eksik?**','','','**Doğrusu ve kaynağı (varsa):**',''].join('\n');
 return ISSUES_URL+'?title='+encodeURIComponent('Yanlış bilgi: '+clip(topic,80))+'&body='+encodeURIComponent(body);
}
export default function ReportLink({kind,topic}:{kind:string;topic:string}){
 return <a className="report-link" href={reportUrl(kind,topic)} target="_blank" rel="noopener noreferrer" onClick={e=>{e.currentTarget.href=reportUrl(kind,topic);}} aria-label={`Yanlış bilgi bildir: ${clip(topic,60)}. GitHub'da açılır.`}>Yanlış bilgi bildir ↗</a>;
}
