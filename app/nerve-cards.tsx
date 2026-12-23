import type { Atlas } from './anatomy';
import ClinicalNavigation from './clinical-navigation';
import { chosen } from './spine-clinic-route';
import { NERVE_CARDS } from './spine-nerve-data';
import { SpineNerves } from './spine-nerves';
import { workspaceHash } from './workspace-route';
import './spine-clinic.css';

/** Klinik > Nöroloji > Sinir kartları. */
export default function NerveCards({ atlas, variant }: { atlas: Atlas; variant?: string }) {
  return <section className="anatomy-lab cmp cmp-neuro cmp-spine glass" aria-label="Sinir kartları">
    <header className="cmp-head"><h2>Klinik</h2><ClinicalNavigation active="nerves"/></header>
    <div className="cmp-body">
      <SpineNerves atlas={atlas} id={chosen(variant, ['femoral', ...NERVE_CARDS.map(c => c.id)])} onOpen={compare => { location.hash = workspaceHash({ lesson: 'nerve-cards', compare }); }}/>
    </div>
  </section>;
}
