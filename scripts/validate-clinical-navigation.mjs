import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import ClinicalNavigation from '../app/clinical-navigation.tsx';
import {parseWorkspaceRoute} from '../app/workspace-route.ts';

const links=props=>[...renderToStaticMarkup(React.createElement(ClinicalNavigation,props)).matchAll(/<a href="([^"]+)"([^>]*)>(.*?)<\/a>/g)]
  .map(([,href,attributes,label])=>({route:parseWorkspaceRoute(href.replaceAll('&amp;','&')),current:/aria-current="(\w+)"/.exec(attributes)?.[1],label:label.replace(/<[^>]+>/g,'')}));
const top=['Testler','Nöroloji','Ölçüm'],tabs=['Kök düzeyi','Sinirler','Alıştır'],nervePages=['Harita','Sinir kartları','Kök mü, sinir mi?'];
for(const active of ['tests','measures']){
  const found=links({active});
  assert.deepEqual(found.map(x=>x.label),top);
  assert.deepEqual(found.filter(x=>x.current).map(x=>x.label),[active==='tests'?'Testler':'Ölçüm']);
}
for(const [active,tab,page] of [['roots',0],['nerve-map',1,0],['nerves',1,1],['compare',1,2],['practice',2]]){
  const found=links({active,level:'L5',side:'right'}),inNerves=page!==undefined;
  assert.deepEqual(found.map(x=>x.label),[...top,...tabs,...inNerves?nervePages:[]],active);
  assert.deepEqual(found.filter(x=>x.current).map(x=>x.label),['Nöroloji',tabs[tab],...inNerves?[nervePages[page]]:[]],active);
  const root=found.find(x=>x.label==='Kök düzeyi').route;
  assert.deepEqual([root.lesson,root.clinicalMode,root.clinicalLevel,root.side,root.compare],['clinical','dermatomes','L5','right',undefined],'the chosen root and side stay');
  assert.match(found.find(x=>x.label==='Sinirler').route.compare,/^sinir/);
  assert.equal(found.find(x=>x.label==='Alıştır').route.lesson,'neuro-exam');
  if(inNerves){assert.equal(found.at(-2).route.lesson,'nerve-cards');assert.equal(found.at(-1).route.labMode,'neuro');}
}
console.log('PASS: three clinical sections, three neurology tabs, three nerve pages, chosen root and side kept.');
