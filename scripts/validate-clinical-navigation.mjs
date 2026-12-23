import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import ClinicalNavigation from '../app/clinical-navigation.tsx';
import {parseWorkspaceRoute} from '../app/workspace-route.ts';

const links=props=>[...renderToStaticMarkup(React.createElement(ClinicalNavigation,props)).matchAll(/<a href="([^"]+)"([^>]*)>(.*?)<\/a>/g)]
  .map(([,href,attributes,label])=>({route:parseWorkspaceRoute(href.replaceAll('&amp;','&')),current:/aria-current="(\w+)"/.exec(attributes)?.[1],label:label.replace(/<[^>]+>/g,'')}));
const top=['Testler','Nöroloji','Ölçüm'],neurology=['Dermatom','Miyotom','Refleksler','Kök mü, sinir mi?','Sinir kartları'];
for(const active of ['tests','measures']){
  const found=links({active});
  assert.deepEqual(found.map(x=>x.label),top);
  assert.deepEqual(found.filter(x=>x.current).map(x=>x.label),[active==='tests'?'Testler':'Ölçüm']);
}
for(const [index,active] of ['dermatomes','myotomes','reflexes','compare','nerves'].entries()){
  const found=links({active,level:'L5',side:'right'});
  assert.deepEqual(found.map(x=>x.label),[...top,...neurology]);
  assert.deepEqual(found.filter(x=>x.current).map(x=>[x.label,x.current]),[['Nöroloji','true'],[neurology[index],'page']]);
  for(const x of found.filter(x=>['Dermatom','Miyotom'].includes(x.label)))assert.deepEqual([x.route.clinicalLevel,x.route.side],['L5','right'],'the chosen root and side stay');
  assert.equal(found.find(x=>x.label==='Kök mü, sinir mi?').route.labMode,'neuro');
  assert.equal(found.at(-1).route.lesson,'nerve-cards');
}
console.log('PASS: three clinical sections, five neurology pages, one current page each, chosen root and side kept.');
