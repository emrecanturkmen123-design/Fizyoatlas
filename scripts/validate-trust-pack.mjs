import assert from 'node:assert/strict';import React from 'react';import {renderToStaticMarkup as render} from 'react-dom/server';import {readFileSync} from 'node:fs';
import AboutContent,{GENERAL_NOTICE} from '../app/about-content.tsx';import ReportLink,{reportUrl,ISSUES_URL} from '../app/report-link.tsx';import FirstVisitTour,{TOUR_KEY} from '../app/first-visit-tour.tsx';
// General notice: 3-4 sentences, says educational, not diagnosis/treatment, verify with own sources.
assert.equal(GENERAL_NOTICE.split(/(?<=[.!?])\s+/).length,4);assert(/eğitim/.test(GENERAL_NOTICE)&&/tanı koymaz/.test(GENERAL_NOTICE)&&/tedavi/.test(GENERAL_NOTICE)&&/doğrula/.test(GENERAL_NOTICE));
const about=render(React.createElement(AboutContent,{onTour(){}}));assert(about.includes('role="note"')&&about.includes(GENERAL_NOTICE.slice(0,40))&&about.includes('Tanıtımı yeniden göster'));assert(!render(React.createElement(AboutContent)).includes('Tanıtımı yeniden göster'));
// Report link: public GitHub issues only, no e-mail address anywhere.
assert.equal(ISSUES_URL,'https://github.com/emrecanturkmen123-design/Fizyoatlas/issues/new');
const url=reportUrl('Soru','Supraspinatus tendonu açısından omuzda ağrı?','https://atlas.example/#sinama');assert(url.startsWith(ISSUES_URL+'?title=')&&decodeURIComponent(url).includes('Yanlış bilgi: Supraspinatus')&&decodeURIComponent(url).includes('Sayfa:** https://atlas.example/#sinama'));assert(!/mailto:|@[a-z0-9-]+\./i.test(decodeURIComponent(url)));
assert(url.length<2000,'issue link stays short enough for browsers');
const link=render(React.createElement(ReportLink,{kind:'Kas kartı',topic:'soleus'}));assert(link.includes('class="report-link"')&&link.includes('Yanlış bilgi bildir')&&link.includes('rel="noopener noreferrer"'));
// Cards, questions and courses carry the link.
const src=f=>readFileSync(new URL('../app/'+f,import.meta.url),'utf8');
assert(src('education.tsx').includes('<ReportLink kind={')&&src('quiz-panel.tsx').match(/<ReportLink kind="Soru"/g).length===2&&src('regional-course.tsx').includes('<ReportLink kind="Ders"')&&src('knee-course.tsx').includes('<ReportLink kind="Ders"'));
assert(!/mailto:/.test(['report-link.tsx','first-visit-tour.tsx','about-content.tsx'].map(src).join('')),'no e-mail contact in the trust pack');
// First visit tour: three steps, once per browser (key written when it opens), reopened from the info menu.
assert.equal(TOUR_KEY,'fizyoatlas.tur.v1');const tour=src('first-visit-tour.tsx');assert(tour.includes('markTourSeen();onOpenChange(true)'));assert.equal((tour.match(/\{title:'/g)||[]).length,3);
for(const word of ['Beş sekme','Bugün 10 soru','Modelde dokun'])assert(tour.includes(word),word);
const closed=render(React.createElement(FirstVisitTour,{open:false,onOpenChange(){}}));assert.equal(closed,'');
const page=src('page.tsx');assert(page.includes('<FirstVisitTour open={tour} onOpenChange={setTour}/>')&&page.includes('<AboutContent onTour={()=>{setAbout(false);setTour(true);}}/>'));
console.log('trust pack ok');
