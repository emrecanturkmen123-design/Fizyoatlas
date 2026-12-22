import assert from 'node:assert/strict';import fs from 'node:fs';import postcss from 'postcss';import React from 'react';import {create,act} from 'react-test-renderer';
import {THEMES,isThemeColor,themeColor} from '../app/theme-colors.ts';import {THEME_KEY} from '../app/theme.ts';import themeCss from './theme-css.mjs';import ThemePicker from '../app/theme-picker.tsx';
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const lum=hex=>{const [r,g,b]=[1,3,5].map(i=>{const v=parseInt(hex.slice(i,i+2),16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});return .2126*r+.7152*g+.0722*b;};
const contrast=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05);};
assert.deepEqual(THEMES.map(t=>t.id),['bordo','lacivert','petrol','mor','antrasit']);
// Text and button pairs stay readable (4.5:1) and match bordo.
const pairs=[['ink','#2a1216','#f7eeee'],['soft text','#6b5055','#f7eeee'],['soft text, darkest backdrop','#6b5055','#e2cccd'],['accent','#8c1d3b','#f7eeee'],['white on accent','#ffffff','#8c1d3b'],['white on dark','#ffffff','#3b121e'],['small text','#6e5f60','#ffffff'],['active tab','#7f1b36','#f5ebeb']];
for(const {id} of THEMES)console.log(id.padEnd(9),pairs.map(([name,a,b])=>{const c=contrast(themeColor(a,id),themeColor(b,id));assert(c>=4.5,id+' '+name+' '+c);assert(Math.abs(c-contrast(a,b))<.25,id+' '+name);return name+' '+c.toFixed(1);}).join(' · '));
// Every bordo tone keeps its luminance, so no pair in the style sheets gets weaker.
const css=fs.readdirSync('app').filter(f=>f.endsWith('.css')).map(f=>fs.readFileSync('app/'+f,'utf8')).join('\n');
const tones=[...new Set(css.replace(/url\("[^"]*"\)/g,'').match(/#(?:[0-9a-f]{8}|[0-9a-f]{6})\b/gi))].filter(isThemeColor);assert(tones.length>200);
for(const {id} of THEMES)for(const tone of tones){const next=themeColor(tone,id);assert.equal(next.length,tone.length);assert(Math.abs(contrast(next,'#ffffff')/contrast(tone,'#ffffff')-1)<.03,id+' '+tone);}
// Meaning and anatomy colours are not theme colours.
for(const hex of ['#ac4332','#267452','#b83120','#107150','#26795d','#ad5e27','#a3421a','#1a7f93','#14677a','#d9432b','#148a6a','#a8574a','#efbea4','#9c534b','#c05245','#d8b565','#fff','#000'])assert.equal(themeColor(hex,'lacivert'),hex,hex);
// The build step: bordo as written, fixed marks untouched, one block per theme.
const out=(await postcss([themeCss()]).process(':root{--wine:#8c1d3b}.a{color:#8c1d3b;background:url("x#8c1d3b")}.posture-lumbar{fill:#8c1d3b}.fc-page [data-deck=muscle]{--deck:#8c1d3b}.clinical-model-label.x{color:#86223c}.quiz-choices .incorrect{border:1px solid #ac4332}',{from:undefined})).css;
assert(out.includes('.a{color:var(--t8c1d3b,#8c1d3b);background:url("x#8c1d3b")}')&&out.includes('.posture-lumbar{fill:#8c1d3b}')&&out.includes('--deck:#8c1d3b')&&out.includes('.x{color:#86223c}')&&out.includes('solid #ac4332')&&!out.includes('data-tema=bordo'));
for(const {id} of THEMES.slice(1))assert(out.includes(`html[data-tema=${id}]{--t8c1d3b:${themeColor('#8c1d3b',id)}}`));
// Without a theme every style sheet is what it was before this step.
for(const f of fs.readdirSync('app').filter(f=>f.endsWith('.css'))){const source=fs.readFileSync('app/'+f,'utf8'),built=(await postcss([themeCss()]).process(source,{from:undefined})).css;assert.equal(built.replace(/html\[data-tema=[a-z]+\]\{(?:"[^"]*"|[^}"])*\}/g,'').replace(/var\(--t(?:i[0-9a-f]{6}|[0-9a-f]{3,8}),((?:url\("[^"]*"\))|#[0-9a-f]+)\)/gi,'$1').trim(),source.trim(),f);}
const icon=(await postcss([themeCss()]).process(`.b{background:url("data:image/svg+xml,%3Csvg stroke='%232a1216'/%3E") no-repeat}`,{from:undefined})).css;assert(/\.b\{background:var\(--ti[0-9a-f]{6},url\("data:[^"]*%232a1216[^"]*"\)\) no-repeat\}/.test(icon)&&icon.includes('%23'+themeColor('#2a1216','mor').slice(1)));
// The page reads the same key before it paints, and its own first colours are among the published variables.
const html=fs.readFileSync('web/index.html','utf8');assert(html.includes(`localStorage.getItem('${THEME_KEY}')`));for(const [,key] of html.matchAll(/var\(--t([0-9a-f]{6}),/g))assert(css.includes('#'+key),key);
// Choosing: stored, set on the page, back to bordo.
const saved={},root={dataset:{}};globalThis.localStorage={getItem:k=>saved[k]??null,setItem:(k,v)=>{saved[k]=v;}};globalThis.document={documentElement:root,querySelector:()=>null};globalThis.window=Object.assign(new EventTarget(),{});
let view;await act(async()=>{view=create(React.createElement(ThemePicker));});const pick=async id=>act(async()=>{view.root.findByProps({value:id}).props.onChange();});
assert.equal(view.root.findByProps({value:'bordo'}).props.checked,true);await pick('mor');assert.equal(saved[THEME_KEY],'mor');assert.equal(root.dataset.tema,'mor');assert.equal(view.root.findByProps({value:'mor'}).props.checked,true);await pick('bordo');assert.equal(root.dataset.tema,undefined);assert.equal(saved[THEME_KEY],'bordo');
console.log('PASS: '+THEMES.length+' colour themes, '+tones.length+' tones with unchanged contrast, fixed meaning colours, stored choice.');
