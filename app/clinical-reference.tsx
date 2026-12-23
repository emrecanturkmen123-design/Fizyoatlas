import { Button } from '@/components/ui/button';
import { clinicalTestLayers, levels, regions, rootGroup, rootGroups, sensoryLevels, tests, type ClinicalSelection, type ClinicalTestLayer } from './clinical-model';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { MyotomeMuscle } from './myotome-muscles';
import { ALSO_NOTE, alsoChecked, alsoSources } from './myotome-also';
import { MUSCLES } from './education-data';
import { NERVES } from './innervation';
import type { Part } from './anatomy';
import reference from './clinical-reference.json' with { type: 'json' };
import ClinicalNavigation, { ClinicalLink } from './clinical-navigation';
import { clinicalTestPagePath } from './study-page';
import ClinicalTestIllustration from './clinical-test-illustration';
import { DermatomeFigure } from './dermatome-figure';
import { LookalikePair, MapSources, NerveList, RootArea } from './dermatome-panel';
import { MAP_SOURCES } from './sensory-map-data';
import type { MapState } from './spine-clinic-route';

const sources: Record<string, string[]> = reference.sources;
function Sources({ ids, more = [] }: { ids: string[]; more?: readonly (readonly [string, string])[] }) {
  return <details className="clinical-reference-sources">
    <summary>Kaynaklar</summary>
    <ul>{ids.map(id => {
      const [label, url] = sources[id];
      return <li key={id}><a href={url} target="_blank" rel="noreferrer">{label}</a></li>;
    })}{more.map(([label, url]) => <li key={url}><a href={url} target="_blank" rel="noreferrer">{label}</a></li>)}</ul>
  </details>;
}

type Props = {
  value: ClinicalSelection;
  onChange: (value: Partial<ClinicalSelection>) => void;
  parts: Part[];
  muscles: MyotomeMuscle[];
  hasPin: boolean;
  dermatome3D?: boolean;
  onDermatomeView?: (useModel: boolean) => void;
  dermatomeMap?: ReactNode;
  /** What the sensory map shows: roots, skin nerves or a pair that is easily mixed up. */
  map?: MapState;
  onMap?: (map: MapState) => void;
  onPickLevel: (id: string) => void;
};

export default function ClinicalReference({value, onChange, parts, muscles, hasPin, dermatome3D, onDermatomeView, dermatomeMap, map, onMap, onPickLevel}: Props) {
  const { mode, region, side, levelId, testId } = value;
  const panel = useRef<HTMLElement>(null);
  // The marks on the model already offer the regions; a small screen has less room for them.
  const [smallAtFirst] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.('(max-width:767px),(max-height:500px)').matches);
  const [regionsOpen, setRegionsOpen] = useState(smallAtFirst);
  useEffect(()=>{
    if(mode==='tests'&&panel.current)panel.current.scrollTop=0;
  },[mode,region,testId]);
  const visibleTests = tests.filter(test => test.region === region);
  const test = visibleTests.find(test => test.id === testId);
  const level = sensoryLevels.find(level => level.id === levelId)!;
  const rootColor = rootGroup(levelId)?.color;
  const availableLevels = mode === 'dermatomes' ? sensoryLevels : levels;
  const activeMuscle = muscles.find(muscle => muscle.key === value.motorMuscleKey);
  const primaryMuscles = muscles.filter(muscle => muscle.primary);
  const relatedMuscles = muscles.filter(muscle => !muscle.primary);
  const also = mode === 'myotomes' ? alsoChecked(levelId).flatMap(item => { const muscle = muscles.find(entry => entry.key === item.muscle); return muscle ? [{ ...item, name: muscle.name }] : []; }) : [];
  const muscleDetail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (mode === 'myotomes' && activeMuscle) muscleDetail.current?.scrollIntoView({ block: 'nearest' });
  }, [mode, activeMuscle?.key]);
  const relatedTests = tests.filter(item=>item.levels.some(id=>id===levelId));
  // On a phone the lists are below the map: the map comes back with the chosen area in the middle.
  const showOnMap = (area: string) => { if (smallAtFirst) setTimeout(() => panel.current?.querySelector(`.dermatome-map-mobile .sensory-labels [data-area="${area === 'S4–5' ? 'S3' : area}"]`)?.scrollIntoView({ block: 'center' }), 60); };
  const mapMode = mode === 'dermatomes' && !dermatome3D ? map?.mode ?? 'kok' : 'kok';
  const visualTarget = hasPin || parts.length > 0;
  return <section ref={panel} id="atlas-content" className="study-panel glass clinical-reference" data-clinical-mode={mode} aria-label="Klinik Atlas" tabIndex={-1}>
    <div className="panel-heading">
      <strong>Klinik</strong>
    </div>
    <ClinicalNavigation active={mode} level={mode==='tests'?undefined:levelId} side={side}/>
    {mode === 'dermatomes' && <>
      {dermatomeMap}
      <div className="clinical-reference-views" role="group" aria-label="Dermatom görünümü">
        <Button variant={dermatome3D ? 'outline' : 'default'} aria-pressed={!dermatome3D} onClick={() => onDermatomeView?.(false)}>Harita</Button>
        <Button variant={dermatome3D ? 'default' : 'outline'} aria-pressed={!!dermatome3D} onClick={() => onDermatomeView?.(true)}>3D model</Button>
        <Button variant="outline" onClick={() => document.getElementById('dermatom-figuru')?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}>Etiketli figür</Button>
      </div>
      <p className="clinical-reference-hint">{dermatome3D?'Duyu noktasını modelde incelemek için bir kök seç.':mapMode==='ikisi'?'Benzer uyuşma yapan kökü ve siniri yan yana karşılaştır.':'Duyu alanını seçmek için renkli bölgeye dokun.'}</p>
    </>}
    {mode !== 'tests' && mapMode !== 'ikisi' && <div className="clinical-reference-views">
      <Button aria-pressed={side === 'left'} variant="outline" onClick={() => onChange({side:'left'})}>Sol</Button>
      <Button aria-pressed={side === 'right'} variant="outline" onClick={() => onChange({side:'right'})}>Sağ</Button>
      {(mode === 'myotomes' || dermatome3D) && <><Button aria-pressed={value.view === 'front'} variant="ghost" onClick={() => onChange({view:'front',focus:0})}>Ön</Button>
      <Button aria-pressed={value.view === 'back'} variant="ghost" onClick={() => onChange({view:'back',focus:0})}>Arka</Button></>}
    </div>}
    {mode === 'tests' ? <div className="clinical-test-flow">
      {!region ? <>
        <h3>Hangi bölgeyi inceleyeceksin?</h3>
        <p className="clinical-reference-hint">Modelde bir işarete dokun veya listeden seç.</p>
        <details className="clinical-regions" open={regionsOpen} onToggle={event => setRegionsOpen(event.currentTarget.open)}>
          <summary>Bölge listesi</summary>
        <div className="clinical-region-grid">
          {regions.map(region => <Button key={region} variant="outline" onClick={() => onChange({region})}>{region}</Button>)}
        </div>
        </details>
      </> : <>
        <div className="clinical-test-navigation">
          <Button variant="ghost" onClick={() => onChange({region:'', view:'front', focus:0})}>← Bölgeler</Button>
          {test && <Button variant="ghost" onClick={() => onChange({testId:''})}>Testleri göster</Button>}
        </div>
        {!test && <>
          <h3>{region} testleri</h3>
          <div className="clinical-test-list">
            {visibleTests.map(test => <Button key={test.id} variant="outline" onClick={() => onChange({testId:test.id})}>{test.title}</Button>)}
          </div>
        </>}
        <details className="clinical-model-settings">
          <summary>Model görünümü</summary>
          <div className="clinical-reference-views" aria-label="Model yönü ve tarafı">
            <Button aria-pressed={side === 'left'} variant="outline" onClick={() => onChange({side:'left'})}>Sol</Button>
            <Button aria-pressed={side === 'right'} variant="outline" onClick={() => onChange({side:'right'})}>Sağ</Button>
            <Button aria-pressed={value.view === 'front'} variant="ghost" onClick={() => onChange({view:'front',focus:0})}>Ön</Button>
            <Button aria-pressed={value.view === 'back'} variant="ghost" onClick={() => onChange({view:'back',focus:0})}>Arka</Button>
            {visualTarget && <Button variant="outline" onClick={() => onChange({focus:value.focus+1})}>Yakın göster</Button>}
          </div>
          <label className="atlas-region">Model katmanı
            <select value={value.testLayer ?? 'anatomy'} onChange={event => onChange({testLayer:event.target.value as ClinicalTestLayer})}>
              {Object.entries(clinicalTestLayers).filter(([id])=>id!=='target'||parts.length>0).map(([id,label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
        </details>
      </>}
    </div> : visualTarget && (mode === 'myotomes' || dermatome3D) && <Button variant="outline" onClick={() => onChange({focus:value.focus+1})}>Modelde yakından göster</Button>}
    {mapMode === 'sinir' && <NerveList area={map?.area} side={side} phone={smallAtFirst} onArea={area => {
      onMap?.({ mode: 'sinir', area, frame: map?.frame });
      if (area) showOnMap(area);
    }}/>}
    {mapMode === 'ikisi' && <LookalikePair area={map?.area} onArea={area => onMap?.({ mode: 'ikisi', area })}/>}
    {mapMode !== 'kok' && <><p className="clinical-reference-hint">Sınırlar yaklaşıktır; komşu alanlar örtüşür, kişiden kişiye ve kaynaktan kaynağa değişir.</p><MapSources mode={mapMode}/></>}
    {(mode !== 'tests' || test) && mapMode === 'kok' && <article className="clinical-reference-card" aria-live="polite">
      {mode === 'tests' && test ? <>
        <p className="clinical-reference-hint">{region} · {test.tag}</p>
        <h3>{test.title}</h3>
        <p className="clinical-test-focus">{test.focus}</p>
        <div className="clinical-reference-views">
          <a className="source-link" href={clinicalTestPagePath(test.id)} target="_blank" rel="noreferrer">Test bilgi sayfası ↗</a>
          {test.id==='lachman'&&<ClinicalLink route={{lesson:'osce',compare:'diz'}}>İstasyonda uygula</ClinicalLink>}
          {test.id==='hawkins'&&<ClinicalLink route={{lesson:'osce',compare:'omuz'}}>İstasyonda uygula</ClinicalLink>}
        </div>
        <ClinicalTestIllustration key={test.id} testId={test.id} title={test.title} />
        <p className="clinical-reference-hint">{parts.length > 0 ? 'Model, testle ilişkili anatomik yapıyı vurgular.' : 'Model, testin uygulandığı bölgeyi gösterir.'}</p>
        <dl className="clinical-test-steps">
          {test.position && <div><dt>Uygulama</dt><dd>{test.position}</dd></div>}
          {test.positiveMeaning ? <>
            <div><dt>Test pozitifse neyi düşündürür?</dt><dd>{test.positiveMeaning}</dd></div>
            <div><dt>Pozitiflik kriteri</dt><dd>{test.finding}</dd></div>
          </> : <div><dt>DVT şüphesinde</dt><dd>{test.finding}</dd></div>}
        </dl>
        <details className="clinical-reference-sources">
          <summary>Klinik yorum</summary>
          <p>{test.meaning}</p>
        </details>
        {test.levels.length > 0 && <div className="clinical-reference-views" aria-label="İlgili sinir kökleri">
          {test.levels.flatMap(id => [
            <ClinicalLink key={id+'-duyu'} route={{lesson:'clinical',clinicalMode:'dermatomes',clinicalLevel:id,side}}>{id} dermatomu</ClinicalLink>,
            <ClinicalLink key={id+'-motor'} route={{lesson:'clinical',clinicalMode:'myotomes',clinicalLevel:id,side}}>{id} miyotomu</ClinicalLink>,
          ])}
        </div>}
      </> : <div className="clinical-root-detail" style={{'--root-color': rootColor} as CSSProperties}>
        <div className="clinical-root-heading">
          <span className="clinical-root-badge">{levelId}</span>
          <div><p>{rootGroup(levelId)?.name} · {side === 'left' ? 'Sol' : 'Sağ'}</p>
            <h3>{mode === 'dermatomes' ? (levelId.startsWith('V')?'Yüzün duyu alanı':'Anahtar duyu noktası') : (level.motor||'İlişkili kaslar')}</h3>
          </div>
        </div>
        {mode === 'dermatomes' && <p>{level.sensory}</p>}
        {mode === 'dermatomes' && <RootArea level={levelId}/>}
        {mode === 'dermatomes' && <p className="clinical-reference-hint">Alanlar şematiktir. Komşu köklerin duyu alanları örtüşebilir.</p>}
        {levels.some(entry=>entry.id===levelId) && <div className="clinical-root-links">
          <p><strong>{mode==='myotomes'?'Duyu noktası':'Anahtar hareket'}</strong> · {mode==='myotomes'?level.sensory:level.motor||'ISNCSCI anahtar motor testi tanımlamaz.'}</p>
          <div className="clinical-reference-views">
            <ClinicalLink route={{lesson:'clinical',clinicalMode:mode==='myotomes'?'dermatomes':'myotomes',clinicalLevel:levelId,side}}>{mode==='myotomes'?'Duyu haritasında göster':'Kasları ve sinirleri göster'}</ClinicalLink>
            {['C5','C6','C7','L4','S1'].includes(levelId)&&<ClinicalLink route={{lesson:'reflexes',compare:levelId}}>İlgili refleks</ClinicalLink>}
            {['C8','T1'].includes(levelId)&&<ClinicalLink route={{lesson:'lab',labMode:'neuro',compare:'c8-t1'}}>C8–T1 ve ulnar sinir</ClinicalLink>}
            {levelId==='L5'&&<ClinicalLink route={{lesson:'lab',labMode:'neuro',compare:'l5-fibular'}}>L5 ve fibularis karşılaştırması</ClinicalLink>}
          </div>
          {relatedTests.length>0&&<details className="clinical-related-muscles">
            <summary>İlişkili klinik testler</summary>
            <div className="clinical-reference-views">{relatedTests.map(item=>
              <ClinicalLink key={item.id} route={{lesson:'clinical',clinicalMode:'tests',clinicalTest:item.id,side}}>{item.title}</ClinicalLink>)}</div>
          </details>}
        </div>}
        {mode === 'myotomes' && !level.motor && <p>Bu düzey için ISNCSCI anahtar motor testi tanımlamaz.</p>}
        {mode === 'myotomes' && <div className="clinical-muscle-key">
          {activeMuscle && <div className="clinical-innervation" ref={muscleDetail} aria-label="Seçili kasın innervasyonu">
            <h4>{activeMuscle.name}</h4>
            <dl>
              {activeMuscle.innervation.map(entry => {
                const nerve = NERVES.find(item=>item.name===entry.nerve);
                return <div key={entry.nerve}>
                  <dt>{entry.nerve}</dt><dd>{entry.roots}</dd>
                  {nerve&&<ClinicalLink route={{lesson:'study',nerve:nerve.id,side}}>Siniri modelde göster</ClinicalLink>}
                </div>;
              })}
            </dl>
            {MUSCLES.some(item=>item.key===activeMuscle.key)&&<ClinicalLink route={{lesson:'study',muscle:activeMuscle.key,side}}>Atlas kas kartı</ClinicalLink>}
            {activeMuscle.note && <p>{activeMuscle.note}</p>}
            <Button variant="outline" size="sm" onClick={() => onChange({motorMuscleKey:undefined})}>Kök görünümüne dön</Button>
          </div>}
          {primaryMuscles.length > 0 && <MyotomeMuscleList title="Anahtar kaslar" muscles={primaryMuscles}
            active={activeMuscle?.key} onPick={key => onChange({motorMuscleKey:key,focus:value.focus+1})}/>}
          {also.length > 0 && <div className="clinical-myotome-muscles clinical-also-checked">
            <h4>Klinikte ayrıca bakılır</h4>
            <ul>{also.map(item => <li key={item.muscle}><Button variant={activeMuscle?.key === item.muscle ? 'default' : 'outline'} aria-pressed={activeMuscle?.key === item.muscle}
              onClick={() => onChange({motorMuscleKey:item.muscle,focus:value.focus+1})}>{item.move} · {item.name}</Button></li>)}</ul>
            <p>{ALSO_NOTE}</p>
          </div>}
          {relatedMuscles.length > 0 && (primaryMuscles.length ? <details className="clinical-related-muscles">
            <summary>Diğer ilişkili kaslar ({relatedMuscles.length})</summary>
            <Button variant="outline" aria-pressed={!!value.showRelatedMotorMuscles}
              onClick={() => onChange({showRelatedMotorMuscles:!value.showRelatedMotorMuscles,motorMuscleKey:undefined})}>
              {value.showRelatedMotorMuscles ? 'Yalnızca anahtar kasları göster' : 'İlişkili kasları modelde göster'}
            </Button>
            <MyotomeMuscleList muscles={relatedMuscles} active={activeMuscle?.key}
              onPick={key => onChange({motorMuscleKey:key,focus:value.focus+1})}/>
          </details> : <MyotomeMuscleList title="İlişkili kaslar" muscles={relatedMuscles} active={activeMuscle?.key}
            onPick={key => onChange({motorMuscleKey:key,focus:value.focus+1})}/>)}
        </div>}
      </div>}
      <Sources ids={test && mode === 'tests' ? test.sources : mode==='myotomes'?['isncsci','uw_motor','thoracic_motor','abdominal_motor','lumbar_motor','cervical_motor','pelvic_motor','anal_motor','coccygeus_motor']:['isncsci','map_variability','trigeminal']} more={mode === 'dermatomes' ? MAP_SOURCES.kok : mode === 'myotomes' ? alsoSources(levelId) : undefined} />
    </article>}
    {mode !== 'tests' && mapMode === 'kok' && <div className="clinical-root-picker" aria-label="Sinir kökleri">
      {rootGroups.map(group => {
        const groupLevels = availableLevels.filter(level => level.id.startsWith(group.prefix));
        if (!groupLevels.length) return null;
        return <div key={group.prefix} className="clinical-root-group" style={{'--root-color': group.color} as CSSProperties} role="group" aria-label={group.name}>
          <p>{group.name}</p>
          <div className="clinical-root-choices">
            {groupLevels.map(level => <Button key={level.id} variant="outline" aria-pressed={level.id === levelId} onClick={() => { onPickLevel(level.id); if (mode === 'dermatomes') showOnMap(level.id); }}>{level.id}</Button>)}
          </div>
        </div>;
      })}
    </div>}
    {mode === 'dermatomes' && <DermatomeFigure level={levelId}/>}
  </section>;
}

function MyotomeMuscleList({ title, muscles, active, onPick }: {
  title?: string;
  muscles: MyotomeMuscle[];
  active?: string;
  onPick: (key: string) => void;
}) {
  return <div className="clinical-myotome-muscles">
    {title && <h4>{title}</h4>}
    <ul>{muscles.map(muscle => <li key={muscle.key}>
      <Button variant={active === muscle.key ? 'default' : 'outline'} aria-pressed={active === muscle.key}
        onClick={() => onPick(muscle.key)}>{muscle.name}</Button>
    </li>)}</ul>
  </div>;
}
