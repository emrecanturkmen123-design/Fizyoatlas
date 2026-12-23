import type { Atlas } from './anatomy';
import { currentInView } from './clinical-navigation';
import { chosen, parseSpineVariant, spineVariant, SPINE_PAGES, type SpinePage } from './spine-clinic-route';
import { CURVE_IDS, DISC_FORMS, DISC_LEVELS } from './spine-clinic-data';
import { SpineCurves } from './spine-curves';
import { SpineDisc } from './spine-disc';
import { workspaceHash } from './workspace-route';
import './spine-clinic.css';

/** Öğren > Omurga: disc herniation and the curves of the spine. */
export default function SpineTopic({ atlas, variant }: { atlas: Atlas; variant?: string }) {
  const { page, rest } = parseSpineVariant(variant);
  const link = (next: SpinePage, ...parts: string[]) => workspaceHash({ lesson: 'spine-topic', compare: spineVariant(next, ...parts) });
  const open = (next: SpinePage, ...parts: string[]) => { location.hash = link(next, ...parts); };
  return <section className="anatomy-lab cmp cmp-neuro cmp-spine glass" aria-label={`Omurga · ${SPINE_PAGES.find(p => p.id === page)!.label}`}>
    <header className="cmp-head"><h2>Omurga</h2><nav className="clinical-navigation" aria-label="Omurga konusu">
      <div key={page} ref={currentInView} className="clinical-subsections">
        {SPINE_PAGES.map(({ id, label }) => <a key={id} href={link(id)} aria-current={id === page ? 'page' : undefined}>{label}</a>)}
      </div>
    </nav></header>
    <div className="cmp-body" key={page}>
      {page === 'disk' && <SpineDisc level={chosen(rest[0], DISC_LEVELS)} form={chosen(rest[1], ['protruzyon', ...DISC_FORMS])} view={chosen(rest[2], ['kesit', 'tam'])} onOpen={(...parts) => open('disk', ...parts)}/>}
      {page === 'egrilik' && <SpineCurves atlas={atlas} curve={chosen(rest[0], CURVE_IDS)} onOpen={curve => open('egrilik', curve)}/>}
    </div>
  </section>;
}
