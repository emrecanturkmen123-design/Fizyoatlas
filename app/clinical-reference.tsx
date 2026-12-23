import { Button } from '@/components/ui/button';
import { clinicalTestLayers, regions, tests, type ClinicalSelection, type ClinicalTestLayer } from './clinical-model';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { MyotomeMuscle } from './myotome-muscles';
import type { Part } from './anatomy';
import reference from './clinical-reference.json' with { type: 'json' };
import ClinicalNavigation, { ClinicalLink } from './clinical-navigation';
import { clinicalTestPagePath } from './study-page';
import ClinicalTestIllustration from './clinical-test-illustration';
import { rootSources } from './root-card-data';
import { RootLevel } from './root-level';
import { LookalikePair, MapSources, NerveList } from './dermatome-panel';
import { MAP_SOURCES } from './sensory-map-data';
import type { MapState } from './spine-clinic-route';

const sources: Record<string, string[]> = reference.sources;
const muscleSources = ['uw_motor','thoracic_motor','abdominal_motor','lumbar_motor','cervical_motor','pelvic_motor','anal_motor','coccygeus_motor'];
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
  // On a phone the lists are below the map: the map comes back with the chosen area in the middle.
  const showOnMap = (area: string) => { if (smallAtFirst) setTimeout(() => panel.current?.querySelector(`.dermatome-map-mobile .sensory-labels [data-area="${area === 'S4–5' ? 'S3' : area}"]`)?.scrollIntoView({ block: 'center' }), 60); };
  const mapMode = mode === 'dermatomes' && !dermatome3D ? map?.mode ?? 'kok' : 'kok';
  const visualTarget = hasPin || parts.length > 0, roots = mode !== 'tests' && mapMode === 'kok';
  // Another picture or page starts at its top; a chosen muscle scrolls to its own card.
  useEffect(() => { if (panel.current && !value.motorMuscleKey) panel.current.scrollTop = 0; }, [roots, mode, dermatome3D]);
  return <section ref={panel} id="atlas-content" className="study-panel glass clinical-reference" data-clinical-mode={mode} aria-label="Klinik Atlas" tabIndex={-1}>
    <div className="panel-heading">
      <strong>Klinik</strong>
    </div>
    <ClinicalNavigation active={mode === 'tests' ? 'tests' : roots ? 'roots' : 'nerve-map'} level={mode==='tests'?undefined:levelId} side={side}/>
    {roots && <RootLevel value={value} onChange={onChange} parts={parts} muscles={muscles} hasPin={hasPin} dermatome3D={dermatome3D} onDermatomeView={onDermatomeView}
      dermatomeMap={dermatomeMap} onPickLevel={id => { onPickLevel(id); showOnMap(id); }}
      sources={<Sources ids={['isncsci', ...(levelId.startsWith('V') ? ['trigeminal'] : muscleSources), 'map_variability']} more={[...rootSources(levelId), ...MAP_SOURCES.kok]}/>}/>}
    {mode !== 'tests' && !roots && <>
      {dermatomeMap}
      <p className="clinical-reference-hint">{mapMode==='ikisi'?'Benzer uyuşma yapan kökü ve siniri yan yana karşılaştır.':'Duyu alanını seçmek için renkli bölgeye dokun.'}</p>
      {mapMode === 'sinir' && <div className="root-view"><div role="group" aria-label="Taraf">
        <button type="button" aria-pressed={side === 'left'} onClick={() => onChange({side:'left'})}>Sol</button>
        <button type="button" aria-pressed={side === 'right'} onClick={() => onChange({side:'right'})}>Sağ</button>
      </div></div>}
    </>}
    {mode === 'tests' && <div className="clinical-test-flow">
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
    </div>}
    {mapMode === 'sinir' && <NerveList area={map?.area} side={side} phone={smallAtFirst} onArea={area => {
      onMap?.({ mode: 'sinir', area, frame: map?.frame });
      if (area) showOnMap(area);
    }}/>}
    {mapMode === 'ikisi' && <LookalikePair area={map?.area} onArea={area => onMap?.({ mode: 'ikisi', area })}/>}
    {mapMode !== 'kok' && <><p className="clinical-reference-hint">Sınırlar yaklaşıktır; komşu alanlar örtüşür, kişiden kişiye ve kaynaktan kaynağa değişir.</p><MapSources mode={mapMode}/></>}
    {mode === 'tests' && test && <article className="clinical-reference-card" aria-live="polite">
      <>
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
      </>
      <Sources ids={test.sources}/>
    </article>}
  </section>;
}
