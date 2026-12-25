import {createRemoteJWKSet,jwtVerify} from 'jose';
import type {Database} from './db';
import {sitePage} from './site-page';

/**
 * Optional Google sign-in: OpenID Connect authorization code flow with PKCE, state and nonce.
 * Only Google's `sub` is kept, as the account key. The e-mail address and Google's tokens are never stored.
 */
export interface GoogleEnv {GOOGLE_CLIENT_ID?:string;GOOGLE_CLIENT_SECRET?:string;AUTH_PROVIDER?:string;DB?:Database}
/** The button, the login address and session cookies all depend on this: without both keys nothing is active. */
export const googleReady=(env:GoogleEnv)=>env.AUTH_PROVIDER==='cloudflare'&&!!env.GOOGLE_CLIENT_ID&&!!env.GOOGLE_CLIENT_SECRET&&!!env.DB;

export const GOOGLE={
 authorize:'https://accounts.google.com/o/oauth2/v2/auth',
 token:'https://oauth2.googleapis.com/token',
 keys:'https://www.googleapis.com/oauth2/v3/certs',
 issuers:['https://accounts.google.com','accounts.google.com'],
};
// `__Host-` cookies must be Secure, belong to this exact host and cannot be planted by a sibling subdomain.
export const SESSION_COOKIE='__Host-fizyo_oturum',FLOW_COOKIE='__Host-fizyo_giris';
export const SESSION_SECONDS=30*86400,FLOW_SECONDS=600;
const cookie=(name:string,value:string,seconds:number)=>`${name}=${value}; Path=/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Lax`;
export const clearSessionCookie=cookie(SESSION_COOKIE,'',0);
const clearFlowCookie=cookie(FLOW_COOKIE,'',0);

/** Only a place inside the atlas; anything else (other hosts, other paths, line breaks) opens the study page. */
export function safeReturnTo(value:string|null){return value&&/^\/#[\x21-\x7e]{0,300}$/.test(value)?value:'/#calismalarim';}

function readCookie(request:Request,name:string){return request.headers.get('Cookie')?.split(';').map(v=>v.trim()).find(v=>v.startsWith(name+'='))?.slice(name.length+1)||null;}
const base64url=(bytes:Uint8Array)=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
const randomToken=()=>base64url(crypto.getRandomValues(new Uint8Array(32)));
const sha256=async(text:string)=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)));
/** The database only holds a hash, so a copy of it cannot be used to sign in. */
const sessionHash=async(token:string)=>[...await sha256(token)].map(b=>b.toString(16).padStart(2,'0')).join('');
function sessionToken(request:Request){const token=readCookie(request,SESSION_COOKIE);return token&&/^[A-Za-z0-9_-]{43}$/.test(token)?token:null;}

export async function googleIdentity(request:Request,env:GoogleEnv):Promise<{id:string}|null>{
 const token=sessionToken(request);if(!token||!env.DB)return null;
 const rows=await env.DB.prepare('SELECT user_id FROM auth_sessions WHERE token_hash = ? AND expires_at > ?').bind(await sessionHash(token),Date.now()).all<{user_id:string}>();
 return rows.results[0]?{id:rows.results[0].user_id}:null;
}
/** Signing out always clears the cookie, also when the stored session is already gone. */
export async function endSession(request:Request,env:GoogleEnv){
 const token=sessionToken(request);
 if(token&&env.DB)try{await env.DB.prepare('DELETE FROM auth_sessions WHERE token_hash = ?').bind(await sessionHash(token)).run();}catch{console.error('Session could not be removed');}
}

// Shared between requests so Google's keys are not fetched for every sign-in.
let keys:ReturnType<typeof createRemoteJWKSet>|undefined;
/** Checks signature, issuer, audience, expiry and nonce. Returns the account key or throws. */
export async function verifyGoogleToken(token:string,clientId:string,nonce:string){
 keys??=createRemoteJWKSet(new URL(GOOGLE.keys));
 const {payload}=await jwtVerify(token,keys,{issuer:GOOGLE.issuers,audience:clientId,algorithms:['RS256'],requiredClaims:['exp','iat','sub','nonce']});
 if(payload.nonce!==nonce)throw Error('nonce');
 if(payload.azp!==undefined&&payload.azp!==clientId)throw Error('azp');
 if(!payload.sub||!/^[\x21-\x7e]{1,255}$/.test(payload.sub))throw Error('sub');
 return 'google:'+payload.sub;
}

function redirect(location:string,...cookies:string[]){
 const headers=new Headers({Location:location,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'});
 for(const c of cookies)headers.append('Set-Cookie',c);
 return new Response(null,{status:302,headers});
}
function problem(status:number,text:string,returnTo:string){
 const again='/auth/login?return_to='+encodeURIComponent(returnTo);
 return new Response(sitePage({title:'Giriş tamamlanamadı',head:'<meta name="robots" content="noindex">',content:`<h1>Giriş tamamlanamadı</h1><p>${text}</p><p>Atlası giriş yapmadan da kullanabilirsin. Bu tarayıcıdaki çalışma kayıtların değişmedi.</p><a class="action" href="${again}">Yeniden dene</a><a class="action" href="/">Atlası aç</a>`}),
  {status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",'Set-Cookie':clearFlowCookie}});
}

/** Handles the login and callback addresses; null for every other address or while the keys are missing. */
export async function googleResponse(request:Request,env:GoogleEnv):Promise<Response|null>{
 const url=new URL(request.url),login=['/auth/login','/signin-with-chatgpt'].includes(url.pathname);
 if(!login&&url.pathname!=='/auth/callback'||!googleReady(env))return null;
 if(request.method!=='GET')return new Response('Method not allowed',{status:405,headers:{Allow:'GET'}});
 const local=['localhost','127.0.0.1'].includes(url.hostname);
 if(url.protocol==='http:'&&!local){url.protocol='https:';return redirect(url.href);}
 return login?startLogin(url,env):finishLogin(request,url,env);
}

async function startLogin(url:URL,env:GoogleEnv){
 const state=randomToken(),nonce=randomToken(),verifier=randomToken(),returnTo=safeReturnTo(url.searchParams.get('return_to'));
 const target=new URL(GOOGLE.authorize);
 target.search=new URLSearchParams({client_id:env.GOOGLE_CLIENT_ID!,redirect_uri:url.origin+'/auth/callback',response_type:'code',scope:'openid email',state,nonce,code_challenge:base64url(await sha256(verifier)),code_challenge_method:'S256',prompt:'select_account'}).toString();
 return redirect(target.href,cookie(FLOW_COOKIE,[state,nonce,verifier,encodeURIComponent(returnTo)].join('.'),FLOW_SECONDS));
}

async function finishLogin(request:Request,url:URL,env:GoogleEnv){
 const [state,nonce,verifier,...rest]=(readCookie(request,FLOW_COOKIE)??'').split('.');
 let returnTo=safeReturnTo(null);try{returnTo=safeReturnTo(decodeURIComponent(rest.join('.')));}catch{}
 // The state must match the browser that started this sign-in; otherwise nothing else is looked at.
 if(!state||!nonce||!verifier||url.searchParams.get('state')!==state)return problem(400,'Giriş isteği bu tarayıcıyla eşleşmedi ya da süresi doldu.',returnTo);
 if(url.searchParams.get('error')==='access_denied')return redirect(returnTo,clearFlowCookie);
 const code=url.searchParams.get('code');
 if(!code||code.length>2048||url.searchParams.has('error'))return problem(400,'Google girişi onaylamadı.',returnTo);
 let user:string;
 try{
  const answer=await fetch(GOOGLE.token,{method:'POST',redirect:'manual',signal:AbortSignal.timeout(10_000),headers:{'Content-Type':'application/x-www-form-urlencoded',Accept:'application/json'},
   body:new URLSearchParams({grant_type:'authorization_code',code,client_id:env.GOOGLE_CLIENT_ID!,client_secret:env.GOOGLE_CLIENT_SECRET!,redirect_uri:url.origin+'/auth/callback',code_verifier:verifier}).toString()});
  if(!answer.ok){console.error('Google token request refused:',answer.status);throw Error();}
  const token=(await answer.json() as {id_token?:unknown}).id_token;
  if(typeof token!=='string'||token.length>16384)throw Error();
  user=await verifyGoogleToken(token,env.GOOGLE_CLIENT_ID!,nonce);
 }catch{console.error('Google sign-in could not be verified');return problem(502,'Google’dan gelen yanıt doğrulanamadı.',returnTo);}
 const session=randomToken(),now=Date.now(),previous=sessionToken(request);
 try{
  await env.DB!.batch([
   env.DB!.prepare('DELETE FROM auth_sessions WHERE expires_at <= ? OR token_hash = ?').bind(now,previous?await sessionHash(previous):''),
   env.DB!.prepare('INSERT INTO auth_sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)').bind(await sessionHash(session),user,now,now+SESSION_SECONDS*1000),
  ]);
 }catch{console.error('Session could not be stored');return problem(503,'Oturum şu anda açılamıyor. Biraz sonra yeniden dene.',returnTo);}
 return redirect(returnTo,clearFlowCookie,cookie(SESSION_COOKIE,session,SESSION_SECONDS));
}
