import { buttonVariants } from '@/components/ui/button';
import { workspaceHash, type WorkspaceRoute } from './workspace-route';
import { scrollHint } from './scroll-hint';
import type { ClinicalMode } from './clinical-model';

type Section = ClinicalMode | 'compare' | 'measures' | 'reflexes' | 'nerves';

const neurology: ReadonlyArray<{ id: Section; label: string; route: WorkspaceRoute }> = [
  { id: 'dermatomes', label: 'Dermatom', route: { lesson: 'clinical', clinicalMode: 'dermatomes' } },
  { id: 'myotomes', label: 'Miyotom', route: { lesson: 'clinical', clinicalMode: 'myotomes' } },
  { id: 'reflexes', label: 'Refleksler', route: { lesson: 'reflexes' } },
  { id: 'compare', label: 'Kök mü, sinir mi?', route: { lesson: 'lab', labMode: 'neuro', compare: 'l5-fibular' } },
  { id: 'nerves', label: 'Sinir kartları', route: { lesson: 'nerve-cards' } },
];

export function ClinicalLink({ route, children, className, current }: { route: WorkspaceRoute; children: React.ReactNode; className?: string; current?: boolean }) {
  return <a href={workspaceHash(route)} aria-current={current?'page':undefined} className={buttonVariants({variant:'outline',size:'sm',className})}>{children}</a>;
}

/** A narrow row opens at its current page. */
export function currentInView(row: HTMLElement | null) {
  const current = row?.querySelector<HTMLElement>('[aria-current]');
  if (row && current) row.scrollLeft = current.offsetLeft - row.offsetLeft - (row.clientWidth - current.offsetWidth) / 2;
  return scrollHint(row);
}

export default function ClinicalNavigation({ active, level, side }: { active: Section; level?: string; side?: WorkspaceRoute['side'] }) {
  const inNeurology = neurology.some(section => section.id === active);
  // A root and a side stay chosen while moving between the dermatome and myotome pages.
  const href = (route: WorkspaceRoute) => workspaceHash(route.clinicalMode === 'dermatomes' || route.clinicalMode === 'myotomes' ? { ...route, clinicalLevel: level, side } : route);
  return <nav className="clinical-navigation" aria-label="Klinik bölümler">
    <div className="clinical-sections">
      <a href={workspaceHash({ lesson: 'clinical', clinicalMode: 'tests' })} aria-current={active === 'tests' ? 'page' : undefined}>Testler</a>
      <a href={href(neurology[0].route)} aria-current={inNeurology ? 'true' : undefined}>Nöroloji</a>
      <a href={workspaceHash({ lesson: 'measures' })} aria-current={active === 'measures' ? 'page' : undefined}>Ölçüm</a>
    </div>
    {inNeurology && <div key={active} ref={currentInView} className="clinical-subsections" role="group" aria-label="Nöroloji bölümleri">
      {neurology.map(({ id, label, route }) => <a key={id} href={href(route)} aria-current={id === active ? 'page' : undefined}>{label}</a>)}
    </div>}
  </nav>;
}
