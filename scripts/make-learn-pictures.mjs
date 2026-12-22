/** Makes the six Öğren card pictures again: `node scripts/make-learn-pictures.mjs [folder]` (default public/learn).
 * Starts the dev server on a free port, opens web/ogren-cekim.html in a hidden Chrome and writes what the page sends.
 * CHROME_PATH points to another Chrome or Chromium. */
import {spawn} from 'node:child_process';
import {mkdtemp,mkdir,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {createServer} from 'vite';
const folder=resolve(process.argv[2]??'public/learn'),chrome=process.env.CHROME_PATH??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
await mkdir(folder,{recursive:true});
let done,fail;const sent=new Promise((a,b)=>{done=a;fail=b;});
const receiver={name:'learn-pictures',configureServer(server){server.middlewares.use('/learn-pictures',(request,response)=>{const parts=[];request.on('data',d=>parts.push(d));request.on('end',()=>{response.end('ok');done(JSON.parse(Buffer.concat(parts).toString()));});});}};
const server=await createServer({configFile:resolve('vite.config.ts'),plugins:[receiver],server:{host:'127.0.0.1',port:0},logLevel:'error'});await server.listen();
const profile=await mkdtemp(join(tmpdir(),'learn-pictures-')),port=server.httpServer.address().port;
const browser=spawn(chrome,['--headless=new','--no-first-run','--enable-gpu','--use-angle='+(process.platform==='darwin'?'metal':'default'),'--enable-logging=stderr','--user-data-dir='+profile,`http://127.0.0.1:${port}/ogren-cekim.html?kaydet`],{stdio:['ignore','ignore','pipe']});
browser.stderr.on('data',d=>{const text=String(d);if(/CONSOLE.*(error|shader)/i.test(text))console.error(text.trim());});browser.on('error',fail);
const late=setTimeout(()=>fail(new Error('No pictures after three minutes.')),180000);
try{for(const [name,url] of Object.entries(await sent)){const data=Buffer.from(url.split(',')[1],'base64');await writeFile(join(folder,name+'.webp'),data);console.log(name,Math.round(data.length/1024)+' KB');}}
finally{clearTimeout(late);const closed=new Promise(r=>browser.once('close',r));browser.kill();await closed;await server.close();await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
