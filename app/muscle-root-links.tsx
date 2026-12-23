import { ClinicalLink } from './clinical-navigation';
import { levels } from './clinical-model';
import { muscleReview } from './muscle-review';
import { innervationRoots, keyMuscles } from './myotome-muscles';
import { mmtVariant, testsForMuscle } from './muscle-testing-data';

const relatedTests:Record<string,{id:string;name:string}>={
  'psoas major':{id:'thomas',name:'Thomas testi'},
  'tensor fasciae latae':{id:'ober',name:'Ober testi'},
};
export default function MuscleRootLinks({ muscleKey, side }: { muscleKey: string; side?: 'left' | 'right' }) {
  const own = innervationRoots(muscleReview(muscleKey).motorRoots ?? '');
  // A key muscle belongs to the level it is examined for, also when an atlas gives other roots.
  const roots = levels.map(level => level.id).filter(id => own.includes(id) || keyMuscles[id]?.includes(muscleKey));
  const test=relatedTests[muscleKey];
  const strength=testsForMuscle(muscleKey);
  if (!roots.length&&!test&&!strength.length) return null;
  return <>{(roots.length>0||test)&&<section className="muscle-lesson-links">
    <h3>İlişkili miyotomlar</h3>
    <div className="clinical-reference-views">
      {roots.map(id => <ClinicalLink key={id} route={{lesson:'clinical',clinicalMode:'myotomes',clinicalLevel:id,clinicalMuscle:muscleKey,side}}>{id} miyotomu</ClinicalLink>)}
      {test&&<ClinicalLink route={{lesson:'clinical',clinicalMode:'tests',clinicalTest:test.id,side}}>{test.name}</ClinicalLink>}
    </div>
  </section>}
  {strength.length>0&&<section className="muscle-lesson-links">
    <h3>Manuel kas testi</h3>
    <div className="clinical-reference-views">{strength.map(item => <ClinicalLink key={item.id} route={{lesson:'measures',compare:mmtVariant(item.id)}}>{item.title}</ClinicalLink>)}</div>
  </section>}</>;
}
