import {createHash} from 'node:crypto';
import {THEMES,isThemeColor,themeColor} from '../app/theme-colors.ts';
// PostCSS step after Tailwind: #8c1d3b becomes var(--t8c1d3b,#8c1d3b), and each theme sets those variables. Without a theme
// the fallback applies, so bordo is exactly what the style sheets say.
// These keep their colour in every theme: they name a muscle, bone or structure, or belong to a legend or a caption.
export const FIXED=/\.(posture-|breath-|lung-|dermatome-map-(area|highlight)|clinical-diagram-hand|clinical-model-label|berg-shoe)|data-key=hand|data-deck|^\.cmp$/;
const fixed=node=>{for(let n=node.parent;n;n=n.parent)if((n.type==='rule'&&n.selectors.some(s=>FIXED.test(s)))||(n.type==='atrule'&&n.name==='property'))return true;return false;};
export default function themeCss(){return {postcssPlugin:'theme-css',OnceExit(root,{postcss}){
 const used=new Map(),name=(key,value,paint)=>{used.set(key,paint);return `var(--t${key},${value})`;};
 root.walkDecls(d=>{if(!/#|%23/.test(d.value)||fixed(d))return;d.value=d.value.replace(/url\((?:"[^"]*"|'[^']*'|[^)]*)\)|#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/gi,part=>{
  // A drawn icon (data: image) cannot hold a variable, so the whole image becomes one.
  if(part[0]!=='#'){const paint=id=>part.replace(/%23([0-9a-f]{6})\b/gi,(_,hex)=>'%23'+themeColor('#'+hex,id).slice(1));return part.includes('data:image/svg')&&paint('lacivert')!==part?name('i'+createHash('sha1').update(part).digest('hex').slice(0,6),part,paint):part;}
  return isThemeColor(part)?name(part.slice(1).toLowerCase(),part,id=>themeColor(part,id)):part;});});
 if(!used.size)return;
 for(const {id} of THEMES)if(id!=='bordo')root.append(postcss.parse(`html[data-tema=${id}]{${[...used].sort(([x],[y])=>x<y?-1:1).map(([key,paint])=>`--t${key}:${paint(id)}`).join(';')}}`));
}};}
themeCss.postcss=true;
