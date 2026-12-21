import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
// Base UI marks sliders with data-orientation; a bare data-horizontal: variant never matches, so the track had zero height and was invisible.
const slider=read('components/ui/slider.tsx');
assert(!/data-(horizontal|vertical):/.test(slider),'slider must not use data-horizontal:/data-vertical: variants');
assert(slider.includes('data-[orientation=horizontal]:h-1')&&slider.includes('data-[orientation=horizontal]:w-full'),'slider track keeps its height and width');
// Phone layout fixes live in the last stylesheet block.
const css=read('app/vitrin.css'),block=css.slice(css.indexOf('/* Genel hata düzeltmeleri */'));
assert(block.length>100&&css.includes('/* Genel hata düzeltmeleri */'),'bugfix block exists');
assert(/\.studio \.save-motion-button\{top:calc\(66px/.test(block)&&/max-width:calc\(100vw - 196px\)/.test(block),'save-position button sits at the top of the model area on phones');
assert(/body:has\(\.detail-sheet\) \.workspace-layout:not\(\[data-mobile-expanded=true\]\) \.model-toolbar \.mobile-reading-button\{bottom:calc\(68px/.test(block),'Bilgi button clears the selected-structure sheet');
assert(/\.clinical-workbench-controls>\.measure-picker\{margin-left:auto\}/.test(block),'measurement pickers align to the right edge');
console.log('bugfix pass ok');
