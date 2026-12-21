import {tendonQuestionIds} from '../app/tendon-questions.ts';
import {comparisonFor} from '../app/tendon-comparisons.ts';
import fs from 'node:fs';
import path from 'node:path';
import {MUSCLES} from '../app/education-data.ts';
import {muscleReview} from '../app/muscle-review.ts';
import {CLINICAL_STRUCTURES} from '../app/clinical-structures.ts';
import {CONNECTIVE_STUDIES} from '../app/connective-study.ts';
import {TENDON_INFO} from '../app/tendon-data.ts';
import {LIGAMENT_INFO} from '../app/ligament-data.ts';
import {clinicalTestPagePath,studyPagePath} from '../app/study-page.ts';
import {workspaceHash} from '../app/workspace-route.ts';
import {SHOW_LOGIN} from '../app/auth-link.ts';
import {escapeHtml,sitePage} from '../server/site-page.ts';
import {PRIVACY_TITLE,PRIVACY_DESCRIPTION,privacyContent} from '../server/privacy-page.ts';
import reference from '../app/clinical-reference.json' with {type:'json'};
const base=new URL(process.env.FIZYO_PUBLIC_ORIGIN??'https://fizyo-kas-atlasi.efebtrkmn.chatgpt.site').origin,root='dist/client',urls=[];
const escape=escapeHtml;
const source=(url,label)=>`<li><a href="${escape(url)}" target="_blank" rel="noreferrer">${escape(label)} ↗</a></li>`;
const definition=rows=>`<dl>${rows.map(([label,value])=>`<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>`;
function write(url,title,description,content){const file=path.join(root,url,'index.html');fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,sitePage({title,content,head:`<meta name="description" content="${escape(description.slice(0,160))}"><link rel="canonical" href="${base+url}"><meta property="og:title" content="${escape(title)} · Fizyo Atlas"><meta property="og:description" content="${escape(description.slice(0,160))}"><meta property="og:type" content="article"><meta property="og:url" content="${base+url}"><meta property="og:site_name" content="Fizyo Atlas"><meta property="og:locale" content="tr_TR"><meta property="og:image" content="${base}/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/favicon.ico" sizes="32x32"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png">`}));urls.push(url);}
for(const m of MUSCLES){const r=muscleReview(m.key);write(studyPagePath('kas',m.key),m.name,m.tr+'. '+m.action,`<p class="scope">Kas anatomisi · ${escape(m.tr)}</p><h1>${escape(m.name)}</h1>${definition([['Origo',m.origin],['Insertio',m.insertion],['İnnervasyon',m.nerve],['Sinir kökü katkıları',r.roots],['Hareket katkısı',m.action]])}${r.note?`<p>${escape(r.note)}</p>`:''}<p class="scope">Kök katkıları kaynaklara göre değişebilir; klinik miyotom testi veya tek kök lezyonu tanısı değildir.</p><a class="action" href="/${escape(workspaceHash({lesson:'study',muscle:m.key}))}">3D Atlas'ta incele</a><a class="action" href="/${escape(workspaceHash({lesson:'quiz',quizMuscle:m.key}))}">Bu kası çalış · 5 soru</a><h2>Kaynaklar</h2><ul>${source(r.source,r.sourceLabel+' · kas anatomisi')}${source(r.rootSource,'Sinir kökü aralığı')}${source(m.source,'Anatomi kaynağı')}${m.additionalSource?source(m.additionalSource,m.key.startsWith('biceps')?'İkinci başın anatomisi':'Ek anatomi kaynağı'):''}</ul><p class="scope">Kaynak kontrolü: ${escape(r.reviewed)}</p>`);}
for(const s of CLINICAL_STRUCTURES){const info=TENDON_INFO[s.key]??LIGAMENT_INFO[s.key];if(!info)continue;write(studyPagePath('yapi',s.key),s.name,s.region+'. '+info.action,`<p class="scope">${escape(s.kind)} · ${escape(s.region)}</p><h1>${escape(s.name)}</h1><p>${escape(s.note)}</p>${definition([...(info.muscles?[[s.kind==='Retinakulum'||s.kind.includes('kılıf')?'İlişkili dokular':'Bağlı olduğu kas',info.muscles]]:[]),['Tutunma noktaları',info.attachment],['Görevi',info.action]])}<h2>Klinik bağlantı</h2><p>${escape(info.clinical)}</p><p class="scope">Sağlıklı referans anatomidir. Bu gösterim tendon veya bağ gerilimini, yükünü ve yırtığını hesaplamaz.</p><a class="action" href="/${escape(workspaceHash({lesson:'study',tab:'connective',structure:s.key}))}">Atlas'ta incele</a>${tendonQuestionIds(s.key).length?`<a class="action" href="/${escape(workspaceHash({lesson:'quiz',quizTendon:s.key}))}">Bu yapıyı çalış · 5 soru</a>`:''}${comparisonFor(s.key)?`<a class="action" href="/${escape(workspaceHash({lesson:'tendons',compare:comparisonFor(s.key)}))}">Tendonları karşılaştır</a>`:''}${CONNECTIVE_STUDIES[s.key]?.caseId?`<a class="action" href="/${escape(workspaceHash({lesson:'cases',caseId:CONNECTIVE_STUDIES[s.key].caseId}))}">Klinik vakayı çalış</a>`:''}<h2>Kaynaklar</h2><ul>${info.sources.map(x=>source(x.url,x.label)).join('')}</ul>`);}
for(const test of reference.tests){
 const rows=[['Uygulama',test.position],['Pozitif test neyi düşündürür?',test.positiveMeaning],['Bulgu',test.finding],['Yorum',test.meaning]].filter(([,value])=>value);
 const links=test.sources.map(id=>source(reference.sources[id][1],reference.sources[id][0])).join('');
 write(clinicalTestPagePath(test.id),test.title,test.focus,
  `<p class="scope">${escape(test.region)} · ${escape(test.tag)}</p><h1>${escape(test.title)}</h1><p>${escape(test.focus)}</p>${definition(rows)}<a class="action" href="/${escape(workspaceHash({lesson:'clinical',clinicalMode:'tests',clinicalTest:test.id}))}">Klinik Atlas’ta aç</a><h2>Kaynaklar</h2><ul>${links}</ul>`);
}
write('/ogren/','Kas, bağ ve tendon bilgi sayfaları','Kaynaklı kas anatomisi, sinir bağlantıları ve bağ–tendon kartları.','<h1>Bilgi sayfaları</h1><p>Anatomiyi incele, kaynaklarını gör ve ilgili yapıyla çalışmaya devam et.</p><h2>Kaslar</h2><ul>'+[...MUSCLES].sort((a,b)=>a.name.localeCompare(b.name,'tr')).map(m=>`<li><a href="${studyPagePath('kas',m.key)}">${escape(m.name)}</a> · ${escape(m.tr)}</li>`).join('')+'</ul><h2>Bağ ve tendonlar</h2><ul>'+CLINICAL_STRUCTURES.map(s=>`<li><a href="${studyPagePath('yapi',s.key)}">${escape(s.name)}</a></li>`).join('')+'</ul><h2>Klinik testler</h2><ul>'+reference.tests.map(t=>`<li><a href="${clinicalTestPagePath(t.id)}">${escape(t.title)}</a> · ${escape(t.region)}</li>`).join('')+'</ul>');
write('/gizlilik/',PRIVACY_TITLE,PRIVACY_DESCRIPTION,privacyContent(SHOW_LOGIN));
fs.writeFileSync(path.join(root,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['/',...urls].map(url=>'<url><loc>'+escape(base+url)+'</loc></url>').join('')+'</urlset>');
fs.writeFileSync(path.join(root,'robots.txt'),'User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /signin-with-chatgpt\nSitemap: '+base+'/sitemap.xml\n');
console.log('Built '+urls.length+' readable, source-linked education pages and sitemap.');
