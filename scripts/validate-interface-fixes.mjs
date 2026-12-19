import assert from 'node:assert/strict';import fs from 'node:fs';
import {parseDecimal} from '../app/decimal-input.tsx';
import {anatomyLabel} from '../app/anatomy-label.ts';
import {buildSearchIndex,querySearch} from '../app/anatomy-search.ts';
import {workspaceSearch} from '../app/workspace-search.ts';
import {QUESTION_IDS,questionDefinition} from '../app/learning-data.ts';
import {stations} from '../app/clinical-learning-questions.ts';
// A Turkish comma and a dot give the same measurement; unfinished text gives none.
for(const [text,value] of [['2,8',2.8],['2.8',2.8],[' 12 ',12],['0',0]])assert.equal(parseDecimal(text),value);
for(const text of ['','2,','2,8,1','-3','abc','1e3'])assert(Number.isNaN(parseDecimal(text)),text);
// Names keep their own spelling and show the side in Turkish.
assert.equal(anatomyLabel('Left iliococcygeus'),'Sol · Iliococcygeus');
assert.equal(anatomyLabel('right scapula'),'Sağ · Scapula · kürek kemiği');
assert.equal(anatomyLabel('Right Sciatic nerve'),'Sağ · N. ischiadicus');
// Terms a physiotherapy student types.
const index=buildSearchIndex(JSON.parse(fs.readFileSync('public/models/atlas.json'))),find=q=>workspaceSearch(q,querySearch(index,q)).map(r=>r.name).join('|');
for(const [query,name] of [['siyatik sinir','ischiadicus'],['rotator cuff','supraspinatus'],['döndürücü manşet','infraspinatus'],['lachman testi','Lachman'],['schober testi','Schober'],['bel fıtığı','Belden bacağa'],['kuyruk sokumu','Omurga bölgeleri'],['goniometri','Gonyometri'],['scm','sternocleido'],['iliopsoas','psoas'],['skafoid','scaphoid'],['peroneus longus','fibularis longus'],['hemipleji','İnme']])assert(find(query).includes(name),query+' → '+find(query).slice(0,120));
// A question must make sense without the card it came from.
for(const id of QUESTION_IDS)assert(!/(^|\s)bu (kart|kaynak|tendon|atlas)/i.test(questionDefinition(id).prompt),id);
for(const s of stations)assert(questionDefinition('foundation:station-'+s.id+':0').prompt.startsWith(s.scenario),s.id);
console.log('PASS: decimal comma, Turkish side names, student search terms and self-contained quiz prompts.');
