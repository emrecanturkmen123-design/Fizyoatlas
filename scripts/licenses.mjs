import fs from 'node:fs';
import path from 'node:path';

/** Reached through CSS @import, so the bundler does not list them as modules. */
const STYLES=['@fontsource-variable/figtree','tailwindcss','tw-animate-css','shadcn'];
const packageRoot=file=>/^.*[\\/]node_modules[\\/](?:@[^\\/]+[\\/])?[^\\/]+/.exec(file.replace(/^\0/,'').split('?')[0])?.[0];

/** Licence texts of every library whose code is in the published bundle. */
export function licenseText(moduleIds){
 const roots=new Set([...moduleIds.map(packageRoot),...STYLES.map(name=>path.resolve('node_modules',name))].filter(root=>root&&fs.existsSync(path.join(root,'package.json'))));
 const entries=new Map();
 for(const root of roots){
  const {name,version,license,homepage}=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
  const files=fs.readdirSync(root).filter(file=>/^(licen[cs]e|copying|notice)([.-]|$)/i.test(file)&&fs.statSync(path.join(root,file)).isFile());
  entries.set(name+'@'+version,[`${name} ${version}`,`License: ${license??'see text'}`,homepage?`Source: ${homepage}`:'','',...files.map(file=>fs.readFileSync(path.join(root,file),'utf8').trim())].filter((line,i)=>line||i===3).join('\n'));
 }
 const rule='\n\n'+'-'.repeat(72)+'\n\n';
 return 'Fizyo Atlas: licences of the libraries and fonts in this build.\nAnatomy models: /ATTRIBUTION.md\n'+rule.slice(1)+[...entries].sort(([a],[b])=>a.localeCompare(b)).map(([,text])=>text).join(rule)+'\n';
}
