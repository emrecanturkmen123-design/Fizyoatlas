import assert from 'node:assert/strict';import fs from 'node:fs';import postcss from 'postcss';import React from 'react';import {create,act} from 'react-test-renderer';
import {THEMES,isThemeColor,themeColor} from '../app/theme-colors.ts';import {THEME_KEY,loadTheme} from '../app/theme.ts';import themeCss,{LIGHT} from './theme-css.mjs';import {weakWhite} from '../app/sensory-figure.tsx';import {ThemePicker} from '../app/theme-picker.tsx';
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const lum=hex=>{const [r,g,b]=[1,3,5].map(i=>{const v=parseInt(hex.slice(i,i+2),16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});return .2126*r+.7152*g+.0722*b;};
const contrast=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05);};
assert.deepEqual(THEMES.map(t=>t.id),['bordo','lacivert','zumrut','kehribar','gul','koyu']);
// Text and button pairs stay readable (4.5:1) in every theme, each colour in its own role.
const pairs=[['ink','#2a1216','#f7eeee'],['soft text','#6b5055','#f7eeee'],['soft text, darkest backdrop','#6b5055','#e2cccd'],['accent','#8c1d3b','#f7eeee'],['accent on panel','#8c1d3b','#ffffff'],['white on accent','#ffffff','#8c1d3b'],['white on dark','#ffffff','#3b121e'],['small text on panel','#6e5f60','#ffffff'],['active tab','#7f1b36','#f5ebeb'],['right','#107150','#e6f4ec'],['wrong','#a3421a','#fdeae6']];
for(const {id} of THEMES)console.log(id.padEnd(9),pairs.map(([name,a,b])=>{const c=contrast(themeColor(a,id,'t'),themeColor(b,id,'b'));assert(c>=4.5,id+' '+name+' '+c);return name+' '+c.toFixed(1);}).join(' · '));
// Koyu: any text colour is readable on the lightest panel with the model behind it, also the pale greys; no surface has a named colour, which would stay
// light under light text; the outlined labels of the drawings keep dark letters; weak white letters of the sensory map turn black with a white outline.
const styles=fs.readdirSync('app').filter(f=>f.endsWith('.css')).map(f=>fs.readFileSync('app/'+f,'utf8')).join('\n');
for(const [hex] of styles.matchAll(/(?<=[;{ ]color:)#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi)){const c=contrast(themeColor(hex,'koyu').replace(/^#(.)(.)(.)$/,'#$1$1$2$2$3$3'),'#343740');assert(c>=4.5,'koyu text '+hex+' '+c);}
for(const [rule] of styles.matchAll(/[^{}]*\{[^{}]*background(?:-color)?: ?white[^{}]*\}/g))assert(/switch-thumb|clinical-study-spot/.test(rule),rule);
for(const name of ['.special-test-label','.clinical-diagram-label','.clinical-study-spot'])assert(LIGHT.includes(name));
for(const [hex,weak] of [['#4fae6a',true],['#e2603a',true],['#7a3fa0',false]])assert.equal(weakWhite(hex),weak);assert(/\[data-tema=koyu\] \.sensory-labels text\[data-weak\]\{fill:#000;stroke:#fff;/.test(styles));
// The themes are plainly different from each other, and Koyu is dark.
const accents=THEMES.map(({id})=>themeColor('#8c1d3b',id,'b'));for(const a of accents)for(const b of accents)if(a!==b&&![a,b].includes(accents[5]))assert([1,3,5].reduce((sum,i)=>sum+Math.abs(parseInt(a.slice(i,i+2),16)-parseInt(b.slice(i,i+2),16)),0)>110,a+' '+b);
assert(lum(themeColor('#ffffff','koyu','b'))<.03&&lum(themeColor('#2a1216','koyu'))>.8);
const css=fs.readdirSync('app').filter(f=>f.endsWith('.css')).map(f=>fs.readFileSync('app/'+f,'utf8')).join('\n');
const tones=[...new Set(css.replace(/url\("[^"]*"\)/g,'').match(/#(?:[0-9a-f]{8}|[0-9a-f]{6})\b/gi))].filter(isThemeColor);assert(tones.length>200);
// Meaning and anatomy colours are not theme colours.
for(const hex of ['#ac4332','#267452','#b83120','#107150','#26795d','#ad5e27','#a3421a','#1a7f93','#14677a','#d9432b','#148a6a','#a8574a','#efbea4','#9c534b','#c05245','#d8b565','#fff','#000'])for(const id of ['lacivert','zumrut','kehribar','gul'])assert.equal(themeColor(hex,id),hex,hex);
// The build step: bordo as written, fixed marks untouched, one block per theme.
const out=(await postcss([themeCss()]).process(':root{--wine:#8c1d3b}.a{color:#8c1d3b;background:url("x#8c1d3b")}.posture-lumbar{fill:#8c1d3b}.fc-page [data-deck=muscle]{--deck:#8c1d3b}.clinical-model-label.x{color:#86223c}.quiz-choices .incorrect{border:1px solid #ac4332}',{from:undefined})).css;
assert(out.includes('.a{color:var(--t8c1d3b,#8c1d3b);background:url("x#8c1d3b")}')&&out.includes('--deck:var(--ft8c1d3b,#8c1d3b)')&&!out.includes('data-tema=bordo'));
const block=id=>out.match(new RegExp(`html\\[data-tema=${id}\\]\\{([^}]*)\\}`))[1];
for(const {id,dark} of THEMES.slice(1)){assert(block(id).includes(`--t8c1d3b:${themeColor('#8c1d3b',id)}`));if(!dark)assert(!/--f|ac4332/.test(block(id)),id);}
assert(out.includes('.clinical-model-label){')&&out.includes('--t8c1d3b:initial'));
// Without a theme every style sheet is what it was before this step.
for(const f of fs.readdirSync('app').filter(f=>f.endsWith('.css'))){const source=fs.readFileSync('app/'+f,'utf8'),built=(await postcss([themeCss()]).process(source,{from:undefined})).css;const plain=postcss.parse(built.replace(/var\(--(?:i[0-9a-f]{6}|f?[tebrs][0-9a-f]{3,8}|fi[0-9a-f]{6}),((?:url\("[^"]*"\))|#[0-9a-f]+)\)/gi,'$1').replace(/var\((--[\w]+(?:-\w+)*?)-b,var\(\1\)\)/g,'var($1)'));plain.walkRules(r=>{if(/data-tema/.test(r.selector))r.remove();});plain.walkDecls(/^--.*-b$/,d=>d.remove());const before=postcss.parse(source);before.walkRules(r=>{if(/data-tema/.test(r.selector))r.remove();});assert.equal(plain.toString().replace(/\s+/g,''),before.toString().replace(/\s+/g,''),f);}
const icon=(await postcss([themeCss()]).process(`.b{background:url("data:image/svg+xml,%3Csvg stroke='%232a1216'/%3E") no-repeat}`,{from:undefined})).css;assert(/\.b\{background:var\(--i[0-9a-f]{6},url\("data:[^"]*%232a1216[^"]*"\)\) no-repeat\}/.test(icon)&&icon.includes('%23'+themeColor('#2a1216','mor').slice(1)));
// The page reads the same key before it paints, and its own first colours are among the published variables.
const html=fs.readFileSync('web/index.html','utf8');assert(html.includes(`localStorage.getItem('${THEME_KEY}')`));for(const [,key] of html.matchAll(/var\(--[tb]([0-9a-f]{6}),/g))assert(css.includes('#'+key),key);
// Choosing: stored, set on the page, back to bordo.
const saved={},root={dataset:{}};globalThis.localStorage={getItem:k=>saved[k]??null,setItem:(k,v)=>{saved[k]=v;}};globalThis.document={documentElement:root,querySelector:()=>null};globalThis.window=Object.assign(new EventTarget(),{});
let view;await act(async()=>{view=create(React.createElement(()=>{const [chosen,onChoose]=React.useState('bordo');return React.createElement(ThemePicker,{chosen,onChoose});}));});const pick=async id=>act(async()=>{view.root.findByProps({value:id}).props.onChange();});
assert.equal(view.root.findByProps({value:'bordo'}).props.checked,true);await pick('koyu');assert.equal(saved[THEME_KEY],'koyu');assert.equal(root.dataset.tema,'koyu');assert.equal(view.root.findByProps({value:'koyu'}).props.checked,true);await pick('bordo');assert.equal(root.dataset.tema,undefined);assert.equal(saved[THEME_KEY],'bordo');
saved[THEME_KEY]='petrol';assert.equal(loadTheme(),'bordo');
// Tema has its own button in the top bar; the information panel no longer holds it.
assert(/<Search[^\n]*<ThemeButton\/>/.test(fs.readFileSync('app/page.tsx','utf8'))&&!/ThemePicker|ThemeButton/.test(fs.readFileSync('app/about-content.tsx','utf8')));
console.log('PASS: '+THEMES.length+' colour themes, '+tones.length+' bordo tones, fixed meaning colours, stored choice.');
