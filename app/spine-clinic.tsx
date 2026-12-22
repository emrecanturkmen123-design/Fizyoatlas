import type { Atlas } from './anatomy';
import ClinicalNavigation from './clinical-navigation';
import { chosen, parseSpineVariant, spineVariant, SPINE_PAGES, type SpinePage } from './spine-clinic-route';
import { CURVE_IDS, DISC_FORMS, DISC_LEVELS, LUMBAR } from './spine-clinic-data';
import { SpineCurves } from './spine-curves';
import { SpineDisc } from './spine-disc';
import { NERVE_CARDS } from './spine-nerve-data';
import { SpineNerves } from './spine-nerves';
import { SpineSkin } from './spine-skin';
import { SpineLevels } from './spine-levels';
import { workspaceHash } from './workspace-route';
import './spine-clinic.css';

export default function SpineClinic({ atlas, variant }: { atlas: Atlas; variant?: string }) {
  const { page, rest } = parseSpineVariant(variant);
  const open = (next: SpinePage, ...parts: string[]) => { location.hash = workspaceHash({ lesson: 'spine-clinic', compare: spineVariant(next, ...parts) }); };
  return <section className="anatomy-lab cmp cmp-neuro cmp-spine glass" aria-label={`Omurga · ${SPINE_PAGES.find(p => p.id === page)!.label}`}>
    <header className="cmp-head"><h2>Klinik</h2><ClinicalNavigation active="spine" spinePage={page}/></header>
    <div className="cmp-body" key={page}>
      {page === 'seviye' && <SpineLevels atlas={atlas} level={chosen(rest[0], LUMBAR)} view={chosen(rest[1], ['sinir', 'yer'])} onOpen={(level, view) => open('seviye', level, view)}/>}
      {page === 'disk' && <SpineDisc level={chosen(rest[0], DISC_LEVELS)} form={chosen(rest[1], ['protruzyon', ...DISC_FORMS])} view={chosen(rest[2], ['kesit', 'tam'])} onOpen={(...parts) => open('disk', ...parts)}/>}
      {page === 'egrilik' && <SpineCurves atlas={atlas} curve={chosen(rest[0], CURVE_IDS)} onOpen={curve => open('egrilik', curve)}/>}
      {page === 'duyu' && <SpineSkin atlas={atlas} view={chosen(rest[0], ['kok', 'sinir', 'ikisi'])} area={rest[1]} onOpen={(view, area) => open('duyu', view, ...(area ? [area] : []))}/>}
      {page === 'sinir' && <SpineNerves atlas={atlas} id={chosen(rest[0], ['femoral', ...NERVE_CARDS.map(c => c.id)])} onOpen={id => open('sinir', id)}/>}
    </div>
  </section>;
}
