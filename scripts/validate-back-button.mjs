// One press of back is one step: an open window closes first, and the arrow itself must be touchable.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {WorkspaceHistory} from '../app/workspace-history.ts';
import {backLayers,watchBackLayers} from '../app/back-layers.ts';
import {parseWorkspaceRoute} from '../app/workspace-route.ts';

const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function browser(hash){
 const events=new EventTarget();let entries=[{hash:'(another site)',state:null},{hash,state:null}],index=1;
 const travel=steps=>setTimeout(()=>{const before=entries[index].hash;index+=steps;assert(index>0,'back never leaves the site from a page inside it');events.dispatchEvent(new Event('popstate'));if(before!==entries[index].hash)events.dispatchEvent(new Event('hashchange'));},5);
 return {location:{get hash(){return entries[index].hash;}},addEventListener:events.addEventListener.bind(events),dispatchEvent:events.dispatchEvent.bind(events),
  history:{get state(){return entries[index].state;},pushState(state,_,h){entries.splice(index+1);entries.push({hash:h,state});index++;},replaceState(state,_,h){entries[index]={hash:h,state};},back(){travel(-1);},go(steps){travel(steps);},forward(){travel(1);}},
  get index(){return index;},get length(){return entries.length;}};
}
function open(hash){
 const page=browser(hash),nav=new WorkspaceHistory(page),shown=[];
 const arrive=event=>{if(event&&nav.handleLayer(event.type))return;nav.adopt(event?.type);shown.push(page.location.hash);};
 arrive();page.addEventListener('popstate',arrive);page.addEventListener('hashchange',arrive);const unwatch=watchBackLayers(()=>nav.syncLayers());
 return {page,nav,shown,unwatch,back:()=>nav.back(parseWorkspaceRoute(page.location.hash))};
}
const windows=[];
function openWindow(name){const layer={close(){closeWindow(name);}};windows.push({name,layer});backLayers.push(layer);}
function closeWindow(name){const i=windows.findIndex(w=>w.name===name);if(i<0)return;backLayers.splice(backLayers.indexOf(windows[i].layer),1);windows.splice(i,1);}
const names=()=>windows.map(w=>w.name).join();

for(const way of ['browser','arrow']){
 const {page,nav,shown,unwatch,back}=open('#ogren');await wait(5);
 const press=()=>way==='browser'?page.history.back():back();
 nav.write('#atlas');const loads=shown.length;
 openWindow('search');nav.syncLayers();assert.equal(page.location.hash,'#atlas','a window keeps the address');
 openWindow('theme');nav.syncLayers();
 press();await wait(90);assert.equal(names(),'search',way+': the top window closes first');
 press();await wait(90);assert.equal(names(),'',way+': then the one under it');
 assert.equal(page.location.hash,'#atlas');assert.equal(shown.length,loads,way+': the page under a window is not loaded again');
 press();await wait(90);assert.equal(page.location.hash,'#ogren',way+': the next press changes the page');
 // Closed by its own button: no dead step stays behind.
 nav.write('#atlas');openWindow('tools');nav.syncLayers();closeWindow('tools');nav.syncLayers();await wait(90);
 press();await wait(90);assert.equal(page.location.hash,'#ogren',way+': a closed window leaves no step');
 // Adjusted while open: the setting belongs to the page.
 nav.write('#atlas');openWindow('tools');nav.syncLayers();nav.write('#atlas?tur=nerves',true);press();await wait(90);
 assert.equal(names(),'');assert.equal(page.location.hash,'#atlas?tur=nerves',way+': settings survive closing');
 // A page opened from a window replaces the window's step.
 openWindow('search');nav.syncLayers();closeWindow('search');nav.write('#dermatom');nav.syncLayers();await wait(90);
 press();await wait(90);assert.equal(page.location.hash,'#atlas?tur=nerves',way+': one step back from a search result');
 press();await wait(90);assert.equal(page.location.hash,'#ogren');
 unwatch();
}
{// The arrow is outside the theme list, so one press reaches both.
 const {page,nav,unwatch,back}=open('#ogren');nav.write('#atlas');openWindow('theme');nav.syncLayers();
 back();closeWindow('theme');nav.syncLayers();await wait(90);assert.equal(page.location.hash,'#atlas','closing twice is still one step');unwatch();
}
{// Slow phone: the screen follows late, and a second window closes before the first wait is over.
 const {page,nav,unwatch,back}=open('#ogren');nav.write('#atlas');
 const late=name=>{const layer={close(){setTimeout(()=>closeWindow(name),150);}};windows.push({name,layer});backLayers.push(layer);nav.syncLayers();};
 late('search');back();await wait(40);assert.equal(nav.openWindows,0,'a closing window no longer counts');await wait(260);assert.equal(page.location.hash,'#atlas');assert.equal(page.index,2);
 openWindow('theme');nav.syncLayers();await wait(250);closeWindow('theme');nav.syncLayers();await wait(500);assert.equal(page.index,2,'waits do not add up to a second step');
 // A window that refuses to close keeps its step.
 const busy={close(){}};backLayers.push(busy);nav.syncLayers();back();await wait(480);assert.equal(page.index,3);assert.equal(page.location.hash,'#atlas');backLayers.splice(0);nav.syncLayers();await wait(60);assert.equal(page.index,2);unwatch();
}
{// Forward to a window that is gone does not strand the visitor.
 const {page,nav,unwatch}=open('#ogren');nav.write('#atlas');openWindow('tools');nav.syncLayers();page.history.back();await wait(90);
 page.history.forward();await wait(90);assert.equal(page.index,2);assert.equal(page.location.hash,'#atlas');unwatch();
}

// The title lets touches through to the model; the arrow inside it must take them (broken from 2026-12-21 until this check).
const css=readFileSync('app/vitrin.css','utf8');assert.match(css,/\.identity \.workspace-back:not\(:disabled\)\{pointer-events:auto\}/,'the back arrow takes touches');
// Every window that keeps its own open state has a back step.
for(const file of readdirSync('app').filter(name=>name.endsWith('.tsx'))){const text=readFileSync('app/'+file,'utf8');if(/<(Sheet|Dialog|AlertDialog|Popover|Drawer)\b[ >]/.test(text)&&file!=='first-visit-tour.tsx')assert.match(text,/useBackLayer\(/,file+' opens a window without a back step');}
assert.match(readFileSync('app/page.tsx','utf8'),/useBackLayer\(tour,/);
// Two writers of one address left two dead steps from the second course on; the test renderer batches them away, so read the source.
for(const line of readFileSync('app/page.tsx','utf8').split('\n').filter(line=>/<(KneeCourse|RegionalCourse) /.test(line))){assert.match(line,/completing\.current=/);assert.doesNotMatch(line,/navigation\.current!?\??\.write\(/,'courses leave writing the address to the page');}
console.log('PASS: windows close one by one before the page changes, by browser back and by the arrow; closed windows, results opened from search, settings and forward leave no dead step; the arrow takes touches.');
