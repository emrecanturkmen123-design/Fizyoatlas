import assert from 'node:assert/strict';import fs from 'node:fs';import {DatabaseSync} from 'node:sqlite';import {createHash} from 'node:crypto';
import {generateKeyPair,exportJWK,SignJWT} from 'jose';
import worker from '../server/worker.ts';import {GOOGLE,safeReturnTo,SESSION_COOKIE,FLOW_COOKIE} from '../server/google-auth.ts';
// A stand-in for Google and for D1; every value here is made up for the test.
const sqlite=new DatabaseSync(':memory:');for(const f of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())sqlite.exec(fs.readFileSync('drizzle/'+f,'utf8'));
let dbDown=false;
const DB={prepare(sql){if(dbDown)throw Error('storage failure');const s=sqlite.prepare(sql);let args=[];return {bind(...v){args=v;return this;},async all(){return {results:s.all(...args)};},async run(){return s.run(...args);}};},async batch(list){sqlite.exec('BEGIN');try{for(const s of list)await s.run();sqlite.exec('COMMIT');return [];}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
const CLIENT='test-client.apps.googleusercontent.com',SECRET='test-only-secret';
const env={AUTH_PROVIDER:'cloudflare',GOOGLE_CLIENT_ID:CLIENT,GOOGLE_CLIENT_SECRET:SECRET,DB},origin='https://atlas.test';
const {publicKey,privateKey}=await generateKeyPair('RS256'),stranger=await generateKeyPair('RS256');
const jwk={...await exportJWK(publicKey),kid:'k1',alg:'RS256',use:'sig'};
let idToken,tokenStatus=200,tokenCalls=[];
const realFetch=globalThis.fetch,realError=console.error;const logged=[];console.error=(...a)=>logged.push(a.join(' '));
globalThis.fetch=async(url,init)=>{if(String(url)===GOOGLE.keys)return Response.json({keys:[jwk]});assert.equal(String(url),GOOGLE.token);tokenCalls.push(new URLSearchParams(init.body));return Response.json({id_token:idToken,access_token:'unused'},{status:tokenStatus});};
const call=(path,{jar={},method='GET',headers={},body,e=env,base=origin}={})=>worker.fetch(new Request(base+path,{method,headers:{...(Object.keys(jar).length?{Cookie:Object.entries(jar).map(([k,v])=>k+'='+v).join('; ')}:{}),...(method==='PUT'?{Origin:origin,'Content-Type':'application/json'}:{}),...headers},body}),e);
const keep=(jar,r)=>{for(const c of r.headers.getSetCookie()){const [,k,v]=/^([^=]+)=([^;]*)/.exec(c);if(v)jar[k]=v;else delete jar[k];}return r;};
async function begin(jar={},returnTo='/#vakalar'){const r=keep(jar,await call('/auth/login?return_to='+encodeURIComponent(returnTo),{jar}));assert.equal(r.status,302);return {jar,r,to:new URL(r.headers.get('Location'))};}
const sign=(claims={},{key=privateKey,alg='RS256',kid='k1'}={})=>new SignJWT({iss:GOOGLE.issuers[0],aud:CLIENT,azp:CLIENT,sub:'1001',email:'ogrenci@example.test',email_verified:true,iat:Math.floor(Date.now()/1000),exp:Math.floor(Date.now()/1000)+3600,...claims}).setProtectedHeader({alg,kid}).sign(key);
const rows=()=>sqlite.prepare('SELECT * FROM auth_sessions ORDER BY created_at').all();
const callback=(jar,query)=>call('/auth/callback?'+new URLSearchParams(query),{jar});
async function signIn(sub='1001',jar={},returnTo){const {to}=await begin(jar,returnTo);idToken=await sign({sub,nonce:to.searchParams.get('nonce')});return {jar,r:keep(jar,await callback(jar,{state:to.searchParams.get('state'),code:'one-time'}))};}
try{
 // Without both keys (or without the database) nothing is offered or handled.
 for(const e of [{...env,GOOGLE_CLIENT_ID:undefined},{...env,GOOGLE_CLIENT_SECRET:''},{...env,DB:undefined}]){assert.deepEqual(await (await call('/api/session',{e})).json(),{authenticated:false});assert.equal((await call('/auth/login',{e})).status,503);assert.equal((await call('/api/account/logout',{e,method:'PUT',body:'{}'})).status,405);}
 assert.deepEqual(await (await call('/api/session',{e:{...env,AUTH_PROVIDER:undefined}})).json(),{authenticated:false},'Sites build unchanged');
 assert.deepEqual(await (await call('/api/session')).json(),{authenticated:false,login:'google'});
 // The request sent to Google.
 const {jar,r,to}=await begin(),q=to.searchParams;
 assert.equal(to.origin+to.pathname,GOOGLE.authorize);assert.equal(q.get('scope'),'openid email');assert.equal(q.get('response_type'),'code');assert.equal(q.get('client_id'),CLIENT);assert.equal(q.get('redirect_uri'),origin+'/auth/callback');assert.equal(q.get('code_challenge_method'),'S256');
 for(const k of ['state','nonce','code_challenge'])assert.match(q.get(k),/^[\w-]{43}$/);assert(!to.href.includes(SECRET));
 const flow=r.headers.getSetCookie()[0];for(const part of ['__Host-','HttpOnly','Secure','SameSite=Lax','Path=/','Max-Age=600'])assert(flow.includes(part),part);assert(!/Domain=/i.test(flow));
 const verifier=jar[FLOW_COOKIE].split('.')[2];assert.equal(createHash('sha256').update(verifier).digest('base64url'),q.get('code_challenge'));assert(!to.href.includes(verifier));
 const again=(await begin()).to.searchParams;assert.notEqual(again.get('state'),q.get('state'));assert.notEqual(again.get('nonce'),q.get('nonce'));
 assert.equal((await call('/auth/login',{base:'http://atlas.test'})).headers.get('Location'),'https://atlas.test/auth/login');
 assert.equal((await call('/auth/login',{method:'POST'})).status,405);
 // State: missing, wrong, from another browser. Google is not even asked.
 const good=await sign({nonce:q.get('nonce')}),state=q.get('state');idToken=good;
 for(const [j,query] of [[jar,{code:'c'}],[jar,{state:'x',code:'c'}],[{},{state,code:'c'}],[{},{state:'',code:'c'}],[{[FLOW_COOKIE]:'..'},{state:'',code:'c'}],[(await begin()).jar,{state,code:'c'}]]){const bad=await callback(j,query);assert.equal(bad.status,400);assert(!bad.headers.getSetCookie().some(c=>c.startsWith(SESSION_COOKIE)));}
 assert.equal((await callback(jar,{state})).status,400);assert.equal((await callback(jar,{state,error:'server_error',code:'c'})).status,400);assert.equal(tokenCalls.length,0);
 const cancelled=await callback(jar,{state,error:'access_denied'});assert.equal(cancelled.status,302);assert.equal(cancelled.headers.get('Location'),'/#vakalar');
 // Every way an ID token can be wrong.
 const nonce=q.get('nonce'),now=Math.floor(Date.now()/1000),b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
 const bad={
  'wrong nonce':await sign({nonce:'other'}),'no nonce':await sign(),'expired':await sign({nonce,exp:now-5}),'no expiry':await sign({nonce,exp:undefined}),
  'other audience':await sign({nonce,aud:'someone-else'}),'other party':await sign({nonce,aud:[CLIENT,'b'],azp:'b'}),'other issuer':await sign({nonce,iss:'https://accounts.google.com.evil.test'}),
  'foreign signature':await sign({nonce},{key:stranger.privateKey}),'unknown key':await sign({nonce},{key:stranger.privateKey,kid:'k2'}),
  'changed content':good.replace(/\.[^.]+\./,'.'+b64({...JSON.parse(Buffer.from(good.split('.')[1],'base64url')),sub:'victim'})+'.'),
  'unsigned':b64({alg:'none'})+'.'+b64({iss:GOOGLE.issuers[0],aud:CLIENT,sub:'1',nonce,iat:now,exp:now+99})+'.',
  'shared-secret signature':await sign({nonce},{key:new TextEncoder().encode(SECRET.padEnd(32,'x')),alg:'HS256'}),
  'no subject':await sign({nonce,sub:undefined}),'odd subject':await sign({nonce,sub:'a b'}),'not a token':'x','missing':undefined};
 for(const [name,token] of Object.entries(bad)){idToken=token;const res=await callback(jar,{state,code:'c'});assert.equal(res.status,502,name);assert(!res.headers.getSetCookie().some(c=>c.startsWith(SESSION_COOKIE)),name);assert.match(await res.text(),/Yeniden dene/);}
 idToken=good;tokenStatus=400;assert.equal((await callback(jar,{state,code:'used'})).status,502);tokenStatus=200;assert.equal(rows().length,0);
 // A correct sign-in.
 tokenCalls=[];const done=keep(jar,await callback(jar,{state,code:'one-time'}));assert.equal(done.status,302);assert.equal(done.headers.get('Location'),'/#vakalar');assert.equal(done.headers.get('Cache-Control'),'no-store');
 assert.deepEqual(Object.fromEntries(tokenCalls[0]),{grant_type:'authorization_code',code:'one-time',client_id:CLIENT,client_secret:SECRET,redirect_uri:origin+'/auth/callback',code_verifier:verifier});
 const set=done.headers.getSetCookie().find(c=>c.startsWith(SESSION_COOKIE));for(const part of ['__Host-','HttpOnly','Secure','SameSite=Lax','Path=/','Max-Age=2592000'])assert(set.includes(part),part);
 assert(!(FLOW_COOKIE in jar),'sign-in cookie is single use');assert.equal((await callback(jar,{state,code:'one-time'})).status,400,'replay');
 const [row]=rows();assert.equal(row.user_id,'google:1001');assert.equal(row.token_hash,createHash('sha256').update(jar[SESSION_COOKIE]).digest('hex'));assert(!JSON.stringify(rows()).includes('ogrenci@'),'no e-mail stored');
 assert.deepEqual(await (await call('/api/session',{jar})).json(),{authenticated:true,login:'google'});
 // The stored hash, a made-up cookie and platform headers open nothing.
 for(const value of [row.token_hash,'A'.repeat(43),"' OR 1=1"])assert.equal((await call('/api/learning',{jar:{[SESSION_COOKIE]:value}})).status,401);
 assert.equal((await call('/api/learning',{headers:{'oai-authenticated-user-id':'google:1001','oai-authenticated-user-email':'a@b.test'}})).status,401);
 // The account key is `sub`: same e-mail, other sub, other account.
 const put=(path,body,jar,headers)=>call(path,{jar,method:'PUT',body:JSON.stringify(body),headers});
 assert.equal((await put('/api/learning/favorite',{key:'deltoid',favorite:true},jar)).status,200);
 const second=(await signIn('2002')).jar;assert.deepEqual((await (await call('/api/learning',{jar:second})).json()).favorites,[]);
 const phone=(await signIn('1001')).jar;assert.deepEqual((await (await call('/api/learning',{jar:phone})).json()).favorites,['deltoid'],'same account on a second device');
 // Bringing the guest records along: dated by when they happened, repeatable, never over newer account answers.
 const Q='deltoid-nerve',P='deltoid-origin',t=Date.now()-86400000;
 const guest={authenticated:true,favorites:['deltoid','biceps-long','yok'].filter(Boolean),answers:[{questionId:Q,correct:true},{questionId:P,correct:false},{questionId:'yok',correct:true}],history:[{attemptId:'guest-try-1',questionId:Q,correct:true,answeredAt:t},{attemptId:'guest-try-0',questionId:Q,correct:false,answeredAt:t-1000},{attemptId:'future-try',questionId:Q,correct:true,answeredAt:t-2000}]};
 for(let i=0;i<2;i++){const r=await put('/api/learning/import',guest,jar);assert.equal(r.status,200);const d=await r.json();assert.equal(d.history.length,3);assert.equal(d.history[0].answeredAt,t);assert.deepEqual(Object.fromEntries(d.answers.map(a=>[a.questionId,a.correct])),{[Q]:true,[P]:false});assert(d.favorites.includes('deltoid')&&!d.favorites.includes('yok'));}
 const {questionDefinition}=await import('../app/learning-data.ts'),def=questionDefinition(P);await put('/api/learning/answer',{questionId:P,choice:def.answer,attemptId:'account-try'},jar);
 const kept=await (await put('/api/learning/import',guest,jar)).json();assert.equal(kept.answers.find(a=>a.questionId===P).correct,true,'account answer kept');
 assert.equal((await (await put('/api/learning/import',{...guest,history:[{attemptId:'future-try-2',questionId:Q,correct:false,answeredAt:Date.now()+9e9}]},second)).json()).history[0].answeredAt<=Date.now(),true);
 for(const wrong of [{},{favorites:[1],answers:[]},{...guest,history:[{attemptId:'x'}]}])assert.equal((await put('/api/learning/import',wrong,jar)).status,400);
 assert.equal((await put('/api/learning/import',guest,{})).status,401);assert.equal((await put('/api/learning/import',guest,jar,{Origin:'https://evil.test'})).status,403);
 // Sign-out: only from the site itself, only this device.
 assert.equal((await call('/api/account/logout',{jar})).status,405);assert.equal((await put('/api/account/logout',{},jar,{Origin:'https://evil.test'})).status,403);assert.equal((await put('/api/account/logout',{},jar,{'Sec-Fetch-Site':'cross-site'})).status,403);
 const old={...jar},out=keep(jar,await put('/api/account/logout',{},jar));assert.equal(out.status,200);assert(!(SESSION_COOKIE in jar));assert.equal((await call('/api/learning',{jar:old})).status,401,'copied cookie is dead');assert.equal((await call('/api/learning',{jar:phone})).status,200);
 assert.equal((await put('/api/account/logout',{},{})).status,200,'repeatable');dbDown=true;const down=await put('/api/account/logout',{},phone);dbDown=false;assert.equal(down.status,200);assert.match(down.headers.get('Set-Cookie'),/Max-Age=0/);
 // Expiry, and signing in again replaces this browser's old session and clears expired ones.
 const third=(await signIn('3003')).jar,first={...third};await signIn('3003',third);assert.equal((await call('/api/learning',{jar:first})).status,401);assert.equal((await call('/api/learning',{jar:third})).status,200);
 sqlite.prepare("UPDATE auth_sessions SET expires_at = ? WHERE user_id = 'google:3003'").run(Date.now()-1);assert.equal((await call('/api/learning',{jar:third})).status,401);await signIn('4004');assert(!rows().some(r=>r.user_id==='google:3003'));
 // Export and deletion: the account's rows and sessions on every device go, others stay.
 const data=await (await call('/api/account/export',{jar:phone})).json();assert.equal(data.account,'google:1001');assert.equal(data.sessions.length,1);assert(!JSON.stringify(data).includes('token_hash'));
 const gone=await put('/api/account/delete',{confirm:true},phone);assert.equal(gone.status,200);assert.match(gone.headers.get('Set-Cookie'),/Max-Age=0/);assert.equal((await call('/api/learning',{jar:phone})).status,401);
 for(const {name} of sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table'").all())assert.equal(sqlite.prepare(`SELECT COUNT(*) n FROM ${name} WHERE user_id = 'google:1001'`).get().n,0,name);
 assert.equal((await call('/api/learning',{jar:second})).status,200);
 // Storage trouble while signing in: no half-open session.
 const late=await begin();idToken=await sign({nonce:late.to.searchParams.get('nonce')});dbDown=true;const failed=await callback(late.jar,{state:late.to.searchParams.get('state'),code:'c'});dbDown=false;assert.equal(failed.status,503);assert(!failed.headers.getSetCookie().some(c=>c.startsWith(SESSION_COOKIE)));
 // Open redirects.
 for(const value of ['https://evil.test','//evil.test','/\\evil.test','/api/account/export','javascript:alert(1)','/#a\r\nSet-Cookie: x=1','/#a b','/#ç',null,''])assert.equal(safeReturnTo(value),'/#calismalarim',String(value));assert.equal(safeReturnTo('/#bolge-dersi?kurs=hand-foundations'),'/#bolge-dersi?kurs=hand-foundations');
 assert.equal((await signIn('5005',{},'//evil.test')).r.headers.get('Location'),'/#calismalarim');
 const planted=await begin();planted.jar[FLOW_COOKIE]=planted.jar[FLOW_COOKIE].replace(/[^.]*$/,encodeURIComponent('https://evil.test'));idToken=await sign({nonce:planted.to.searchParams.get('nonce')});assert.equal((await callback(planted.jar,{state:planted.to.searchParams.get('state'),code:'c'})).headers.get('Location'),'/#calismalarim');
 assert(!logged.join().includes(SECRET)&&!logged.join().includes('ogrenci@'),'nothing private in the log');
}finally{globalThis.fetch=realFetch;console.error=realError;sqlite.close();}
console.log('PASS: Google sign-in hidden without keys; PKCE, state, nonce, signature, issuer, audience and expiry enforced; hashed sessions, sign-out, guest import, export and deletion verified; redirects stay on the site.');
