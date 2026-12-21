import {Component,type ReactNode} from 'react';

/** Outermost error boundary: an unexpected interface error shows a message instead of a blank page. */
export default class AppErrorBoundary extends Component<{children:ReactNode},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 render(){
  if(!this.state.failed)return this.props.children;
  // The address itself may lead to the error, so the start page is offered as well.
  return <main className="loading error glass chunk-error" role="alert"><strong>Bir şeyler ters gitti</strong><p>Sayfa beklenmedik bir hatayla durdu. Bu tarayıcıda kayıtlı çalışmaların silinmedi.</p><button type="button" onClick={()=>location.reload()}>Sayfayı yenile</button><button type="button" onClick={()=>location.assign('/')}>Ana sayfayı aç</button></main>;
 }
}
