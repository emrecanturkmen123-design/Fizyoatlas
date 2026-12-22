import { buttonVariants } from '@/components/ui/button';
import { workspaceHash, type WorkspaceRoute } from './workspace-route';
import { scrollHint } from './scroll-hint';
import type { ClinicalMode } from './clinical-model';
import { spineVariant, SPINE_PAGES, type SpinePage } from './spine-clinic-route';

type Section = ClinicalMode | 'compare' | 'measures' | 'reflexes' | 'spine';

const neurology: ReadonlyArray<{ id: Section; label: string; route: WorkspaceRoute }> = [
  { id: 'dermatomes', label: 'Dermatom', route: { lesson: 'clinical', clinicalMode: 'dermatomes' } },
  { id: 'myotomes', label: 'Miyotom', route: { lesson: 'clinical', clinicalMode: 'myotomes' } },
  { id: 'reflexes', label: 'Refleksler', route: { lesson: 'reflexes' } },
  { id: 'compare', label: 'Kök mü, sinir mi?', route: { lesson: 'lab', labMode: 'neuro', compare: 'l5-fibular' } },
];

export function ClinicalLink({ route, children, className, current }: { route: WorkspaceRoute; children: React.ReactNode; className?: string; current?: boolean }) {
  return <a href={workspaceHash(route)} aria-current={current?'page':undefined} className={buttonVariants({variant:'outline',size:'sm',className})}>{children}</a>;
}

/** A narrow row opens at its current page. */
function atCurrent(row: HTMLElement | null) {
  const current = row?.querySelector<HTMLElement>('[aria-current]');
  if (row && current) row.scrollLeft = current.offsetLeft - row.offsetLeft - (row.clientWidth - current.offsetWidth) / 2;
  return scrollHint(row);
}

export default function ClinicalNavigation({ active, level, side, spinePage }: { active: Section; level?: string; side?: WorkspaceRoute['side']; spinePage?: SpinePage }) {
  const inNeurology = neurology.some(section => section.id === active);
  // A root and a side stay chosen while moving between the dermatome and myotome pages.
  const href = (route: WorkspaceRoute) => workspaceHash(route.clinicalMode === 'dermatomes' || route.clinicalMode === 'myotomes' ? { ...route, clinicalLevel: level, side } : route);
  return <nav className="clinical-navigation" aria-label="Klinik bölümler">
    <div className="clinical-sections">
      <a href={workspaceHash({ lesson: 'clinical', clinicalMode: 'tests' })} aria-current={active === 'tests' ? 'page' : undefined}>Testler</a>
      <a href={href(neurology[0].route)} aria-current={inNeurology ? 'true' : undefined}>Nöroloji</a>
      <a href={workspaceHash({ lesson: 'measures' })} aria-current={active === 'measures' ? 'page' : undefined}>Ölçüm</a>
      <a href={workspaceHash({ lesson: 'spine-clinic' })} aria-current={active === 'spine' ? 'true' : undefined}>Omurga</a>
    </div>
    {inNeurology && <div ref={scrollHint} className="clinical-subsections" role="group" aria-label="Nöroloji bölümleri">
      {neurology.map(({ id, label, route }) => <a key={id} href={href(route)} aria-current={id === active ? 'page' : undefined}>{label}</a>)}
    </div>}
    {active === 'spine' && <div key={spinePage} ref={atCurrent} className="clinical-subsections" role="group" aria-label="Omurga bölümleri">
      {SPINE_PAGES.map(({ id, label }) => <a key={id} href={workspaceHash({ lesson: 'spine-clinic', compare: spineVariant(id) })} aria-current={id === spinePage ? 'page' : undefined}>{label}</a>)}
    </div>}
  </nav>;
}
