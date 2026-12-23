import {createHash} from 'node:crypto';
import {THEMES,themeColor} from '../app/theme-colors.ts';
// PostCSS step after Tailwind: color:#8c1d3b becomes color:var(--t8c1d3b,#8c1d3b), and each theme sets those variables. The
// first letter is the role (text, edge, b = surface, r = chosen surface, shadow). Without a theme the fallback applies, so bordo is exactly what
// the style sheets say.
// These keep their colour in every light theme: they name a muscle, bone or structure, or belong to a legend or a caption.
export const FIXED=/\.(posture-|breath-|lung-|dermatome-map-(area|highlight)|clinical-diagram-hand|clinical-model-label|berg-shoe)|data-key=hand|data-deck|^\.cmp$/;
// These keep light paper, or a white outline around their letters, and their own colours in Koyu.
export const LIGHT=':is(.clinical-study-diagram,.clinical-diagram-stage,.dermatome-map-canvas,.dermatome-figure-views,.cmp-stage,.special-test-label,.clinical-diagram-label,.clinical-study-spot,.clinical-model-label)';
// The chosen tab or segment is white on a tinted track; in Koyu it rises above the track instead of sinking into it.
const CHOSEN=/aria-(pressed|current|selected|checked)|data-(active|state|checked|selected|pressed)|:checked/;
const inside=(node,test)=>{for(let n=node.parent;n;n=n.parent)if(test(n))return true;return false;};
const isFixed=node=>inside(node,n=>n.type==='rule'&&n.selectors.some(s=>FIXED.test(s)));
const isSurface=name=>/^--(paper|page|glass|tint|background|card|popover|accent|secondary|muted)$/.test(name);
const roleOf=prop=>/^background/.test(prop)||isSurface(prop)?'b':/shadow|^filter/.test(prop)?'s':/^(border|outline|column-rule)|^--(border|input|hairline)$/.test(prop)&&!/radius/.test(prop)?'e':'t';
export default function themeCss(){return {postcssPlugin:'theme-css',OnceExit(root,{postcss}){
 const used=new Map(),rootRules=[];
 const swap=(value,role,fixed)=>value.replace(/url\((?:"[^"]*"|'[^']*'|[^)]*)\)|#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/gi,part=>{
  // A drawn icon (data: image) cannot hold a variable, so the whole image becomes one.
  const image=part[0]!=='#';if(image&&!part.includes('data:image/svg'))return part;
  const key=image?'i'+createHash('sha1').update(part).digest('hex').slice(0,6):role+part.slice(1).toLowerCase();
  const colors={};for(const {id,dark} of THEMES)if(id!=='bordo'&&(dark||!fixed)){const next=image?part.replace(/%23([0-9a-f]{6})\b/gi,(_,hex)=>'%23'+themeColor('#'+hex,id).slice(1)):themeColor(part,id,role);if(next.toLowerCase()!==part.toLowerCase())colors[id]=next;}
  if(!Object.keys(colors).length)return part;
  const name='--'+(fixed?'f':'')+key;used.set(name,colors);return `var(${name},${part})`;});
 root.walkRules(rule=>{if(/data-tema/.test(rule.selector))return;
  const fixed=isFixed({parent:rule}),base=/^:root(:root)?(,\s*:host)?$/.test(rule.selector),own=[];
  for(const d of [...rule.nodes]){if(d.type!=='decl'||/^(mask|-webkit-mask|--tw)/.test(d.prop))continue;const source=d.value,role=roleOf(d.prop)==='b'&&CHOSEN.test(rule.selector)?'r':roleOf(d.prop);
   // A named colour used as a surface needs its surface value: --wine gets a companion --wine-b.
   const surface=v=>v.replace(/var\((--(?:ink|ink-soft|wine|wine-dark|petrol|primary|foreground|deck|a|b|c|s))\)/g,'var($1-b,var($1))');
   d.value=swap(role==='b'||role==='r'?surface(source):source,role,fixed);
   if(/^--(ink|ink-soft|wine|wine-dark|petrol|primary|foreground|deck|a|b|c|s)$/.test(d.prop)&&/^(#|var\(--)/.test(source)){const twin=swap(surface(source),'b',fixed);if(twin!==d.value)d.cloneAfter({prop:d.prop+'-b',value:twin});if(base)own.push(`${d.prop}-b:${source}`);}
   if(base&&/#|^var\(/.test(source)&&d.prop.startsWith('--')&&!/font|radius|spacing/.test(d.prop))own.push(`${d.prop}:${source}`);}
  if(own.length)rootRules.push(`html[data-tema=koyu] ${LIGHT}{${own.join(';')}}`);});
 for(const {id} of THEMES){const set=[...used].filter(([,c])=>c[id]).sort(([x],[y])=>x<y?-1:1);if(set.length)root.append(postcss.parse(`html[data-tema=${id}]{${set.map(([name,c])=>name+':'+c[id]).join(';')}}`));
  if(id==='koyu'&&set.length)root.append(postcss.parse(`html[data-tema=koyu] ${LIGHT}{${set.map(([name])=>name+':initial').join(';')}}`));}
 for(const rule of rootRules)root.append(postcss.parse(rule));
}};}
themeCss.postcss=true;
