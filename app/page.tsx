import {backLayers,useBackLayer,watchBackLayers} from './back-layers';
import ThemeButton from './theme-picker';
import {useModelToolLayout} from './use-model-tool-layout';
import ModelToolHeader from './model-tool-header';
import MuscleMovementLinks from './muscle-movement-links';
import ContextOpacityControl from './context-opacity-control';
import MotionInterpretation from './motion-interpretation-view';
import {HAND_MOVES,handBone,handSoftParts,handContextParts,type HandState} from './hand-motion';
import MuscleNerveControls,{type MuscleNervePreview} from './muscle-nerve-controls';
import type {MuscleTool} from './muscle-information';
import AboutContent from './about-content';
import FirstVisitTour from './first-visit-tour';
import {MuscleStudyActions} from './muscle-study-actions';
import WorkspacePanelHandles from './workspace-panel-handles';
import {type RegionalCourseId} from './regional-course-content';
import StudyHub,{type StudyTab} from './study-hub';
import {useKneeCourse} from './use-knee-course';
import {type KneeCourseStep} from './knee-course-data';
import {suggestedComparison} from './comparison-options';


import {useNotebook} from './use-notebook';
import {useNotebookDrafts} from './use-notebook-drafts';
import {newNotebookId,parseNotebookEntry,type NotebookEntry} from './notebook-data';
import {findingScene,findingIds} from './model-finding';
import {TENDON_COMPARISONS} from './tendon-comparisons';
import {tendonQuestionIds} from './tendon-questions';
import {anatomyLabel} from './anatomy-label';
import {parseWorkspaceRoute,workspaceHash,routeIdentity,type WorkspaceRoute} from './workspace-route';
import {WorkspaceHistory,navigationIdentity,parentWorkspaceRoute} from './workspace-history';
import {STUDY_REGIONS} from './study-map';
import {areaParts,boneAreas,boneAreaState} from './bone-areas';
import {boneByKey,boneFor,bonePartLabel,boneParts,bonePaired,bonesIn,boneStartSide,boneTitle,type BoneSide} from './bone-index';
import {CASE_JOURNEYS} from './case-journeys';
import {ELBOW_MOVES} from './elbow-motion';
import {LOWER_MOVES} from './lower-motion';
import {KNEE_MOVES} from './knee-motion';
import {ConnectiveControls} from './connective-controls';
import {CONNECTIVE_STUDIES,connectiveSelection,selectedConnectiveSide,type ConnectiveSide} from './connective-study';
import {CLOSED_MOVEMENT_OPTIONS,movementOptions} from './movement-options';
import {movementLesson,movementRoute,inspectMovement} from './movement-inspection';
import {achillesParts} from './achilles-study';
import {CUFF,cuffParts,type CuffKey} from './shoulder-study';
import {tendonContextParts} from './tendon-context';
import {CLINICAL_STRUCTURES,clinicalStructure} from './clinical-structures';
import type {Exercise} from './case-exercises';
import AtlasIndex from './atlas-index';
import MuscleRootLinks from './muscle-root-links';
import { myotomeMuscles } from './myotome-muscles';
import type { MapView } from './dermatome-map';
import { mapVariant, parseMapState, type MapState } from './spine-clinic-route';
import { clinicalPresentation, defaultClinical, levels as clinicalLevels, sensoryLevels, regions as clinicalRegions, tests as clinicalTests, updateClinicalTests, type ClinicalSelection, type Landmark } from './clinical-model';
import PracticeMenu from './practice-menu';
import {cardsDue} from './learning-review';
import {Disclosure} from './disclosure';

import {spineState,spineRegion,selectSpinePart,vertebraLabel,type SpineRegion} from './spine';
import {separateStructures} from './separation';
import {MUSCLE_GROUPS,ATTACHMENTS} from './attachments';
import {muscleGroupFor,thighStudyState} from './muscle-group-study';
import {selectionPalette} from './selection-palette';
import {SelectionLegend} from './selection-legend';
import {toggleLayer} from './layer-state';
import {muscleKeyMatches} from './education-data';


import {lowerRoles,type LowerState} from './lower-motion';
import {muscleLessons,type MuscleLesson} from './muscle-lessons';

import {useCaseProgress} from './use-case-progress';
import {useLearning} from './use-learning';
import {AUTO_CONTEXT,muscleCamera} from './study-camera';
import {buildDailyPlan,dailyLabel,dailyStatus,loadDailyPlan,saveDailyPlan} from './daily-plan';

import {kneeRoles,type KneeState} from './knee-motion';
import MovementMenu from './movement-menu';
import {lessonFromHash} from './lesson-routes';
import {buildSearchIndex} from './anatomy-search';
import {searchWithCorrection} from './search-correction';
import {pageTitle} from './page-title';
import {searchRowName,searchRowDetails,type WorkspaceSearchResult} from './workspace-search';

import {elbowMuscles,type ElbowState} from './elbow-motion';


import AttachmentControls from './attachment-controls';
import {attachmentTargets,type AttachmentState} from './attachments';

import {SHOULDER_MOVES,shoulderParts,shoulderRoles,type ShoulderState} from './shoulder';
import {advancePlayback} from './shoulder-motion';
import {NERVES,nerveForName,nervesForMuscle,targetParts,sideOf,onSide,sidedName,type Nerve,type Side} from './innervation';
import {CoverageBadges,structureCoverage} from './coverage';
import NerveCard from './nerve-card';
import {muscleComparisonItem,suggestedMuscleComparison} from './muscle-comparison';
import {nerveStudySelection,type NerveFocus} from './nerve-study';
import {MUSCLES,CASES,muscleFor,elementsFor,EducationCard} from './education';
import {flushSync} from 'react-dom';
import {registerAtlasTools} from './agent-tools';
import {Suspense,useEffect,useMemo,useRef,useState} from 'react';
import {lazyPart as lazy,loadChunk} from './chunk-recovery';
import {Activity,ArrowLeft,ArrowUpRight,BookOpen,ChevronRight,ClipboardCheck,Crosshair,MoveHorizontal,PersonStanding,SlidersHorizontal,Stethoscope,Focus,Info,Layers3,Pause,RotateCcw,RotateCw,Search,Share2,X} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Badge} from '@/components/ui/badge';
import {Slider} from '@/components/ui/slider';
import {Switch} from '@/components/ui/switch';
import {Sheet,SheetContent,SheetTitle,SheetDescription} from '@/components/ui/sheet';
import {MobileReadingButton} from './mobile-reading-button';
import {MobileSheetGrip,useMobileSheet} from './mobile-sheet';
import {Combobox,ComboboxInput,ComboboxContent,ComboboxList,ComboboxItem,ComboboxEmpty} from '@/components/ui/combobox';
const DermatomeMap=lazy(()=>import('./dermatome-map'));
const AnatomyScene=lazy(()=>import('./scene'));
const CourseCatalog=lazy(()=>import('./course-catalog'));
const PostureStudy=lazy(()=>import('./posture-study')),BreathingStudy=lazy(()=>import('./breathing-study'));
const FlashcardDeck=lazy(()=>import('./flashcard-deck'));
const RegionalCourse=lazy(()=>import('./regional-course'));
const KneeCourse=lazy(()=>import('./knee-course'));
const SpinePanel=lazy(()=>import('./spine-panel'));
const ShoulderPanel=lazy(()=>import('./shoulder-panel'));
const ElbowPanel=lazy(()=>import('./elbow-panel'));
const KneePanel=lazy(()=>import('./knee-panel'));
const LowerPanel=lazy(()=>import('./lower-panel'));
const HandPanel=lazy(()=>import('./hand-panel'));
const GaitPanel=lazy(()=>import('./gait-panel'));
const LearningPanel=lazy(()=>import('./learning-panel'));
const ClinicalPanel=lazy(()=>import('./clinical-panel'));
const QuizPanel=lazy(()=>import('./quiz-panel'));
const NotebookPanel=lazy(()=>import('./notebook-panel'));
const ClinicalReference=lazy(()=>import('./clinical-reference'));
const MeasureStudy=lazy(()=>import('./measurement-study').then(m=>({default:m.MeasureStudy})));
const MotorPractice=lazy(()=>import('./neuro-practice'));
const Osce=lazy(()=>import('./osce-practice'));
const ReflexStudy=lazy(()=>import('./reflex-study').then(m=>({default:m.ReflexStudy})));
const SpineTopic=lazy(()=>import('./spine-topic'));
const NerveCards=lazy(()=>import('./nerve-cards'));
const AnatomyLab=lazy(()=>import('./anatomy-lab'));
import {DEFAULT_VISIBLE,SYSTEMS,EXPLANATIONS,explanation,layerShows,type Atlas,type Concept,type SceneState,type SystemId,type View} from './anatomy';
const initial:SceneState={explode:0,visible:DEFAULT_VISIBLE,selected:[],isolate:false,view:'three-quarter',rotate:false,reset:0,hidden:[],contextOpacity:1,focus:0};
export default function Home(){
 const [viewerAttempt,setViewerAttempt]=useState(0),[compatibility,setCompatibility]=useState(false);
 const [catalogAttempt,setCatalogAttempt]=useState(0);
 const course=useKneeCourse();const [regionalId,setRegionalId]=useState<RegionalCourseId>('shoulder-foundations');const [courseStep,setCourseStep]=useState<KneeCourseStep|undefined>();const [courseMotion,setCourseMotion]=useState<number|undefined>();const [courseSide,setCourseSide]=useState<"left"|"right"|undefined>();const learning=useLearning();const notebook=useNotebook();const draftStore=useNotebookDrafts(notebook.entries);const notebookDraft=draftStore.draft,setNotebookDraft=draftStore.setDraft;const [labStructure,setLabStructure]=useState<string|undefined>();const [labInitial,setLabInitial]=useState<WorkspaceRoute>({lesson:'lab'}),[labSettings,setLabSettings]=useState<Partial<WorkspaceRoute>>({});
 const caseProgress=useCaseProgress();
 const [shareStatus,setShareStatus]=useState('');const [learningView,setLearningView]=useState<'overview'|'favorites'>('overview');
 const [workspace,setWorkspace]=useState<'atlas'|'movements'|'clinical'|'courses'|'practice'>('atlas');
 const [toolsOpen,setToolsOpen]=useState<'view'|'layers'|'separate'|'selection'|null>(null);
 const [toolbarOpen,setToolbarOpen]=useState(false);
 const [atlasRegion,setAtlasRegion]=useState('all');
 const [clinical,setClinical]=useState(()=>({...defaultClinical,mode:typeof window==='undefined'?'tests':parseWorkspaceRoute(location.hash).clinicalMode??'tests'}));
 const [studyVariant,setStudyVariant]=useState<string|undefined>();
 const [dermatome3D,setDermatome3D]=useState(false);
 const [routeTick,setRouteTick]=useState(0),[gaitInitial,setGaitInitial]=useState(0),[linkedCase,setLinkedCase]=useState<string|undefined>(),[linkedMode,setLinkedMode]=useState<'learn'|'exam'>('learn');
 const [activeCase,setActiveCase]=useState<string|undefined>(),[activeCaseMode,setActiveCaseMode]=useState<'learn'|'exam'>('learn');
 const [quizMuscle,setQuizMuscle]=useState<string|undefined>();
 const [quizTendon,setQuizTendon]=useState<string|undefined>();
 const restoringRoute=useRef(true),settling=useRef(false),pressedOver=useRef(0),completing=useRef(''),lastRouteIdentity=useRef('');
 const navigation=useRef<WorkspaceHistory|null>(null),searchReturn=useRef('#atlas');const [historyTick,setHistoryTick]=useState(0);
 const [atlasTab,setAtlasTab]=useState<'muscles'|'nerves'|'connective'|'bones'>('muscles');
 const [connectiveCase,setConnectiveCase]=useState<{key:string;side:ConnectiveSide}|null>(null);
 const [quizFinding,setQuizFinding]=useState<string|undefined>(undefined);
 const tendonReturn=useRef<{key:string;side:ConnectiveSide}|undefined>(undefined);
 const activeFinding=useRef<string|undefined>(undefined),activeFindingLocked=useRef(false);
 const [findingPick,setFindingPick]=useState<{id:string;questionId:string;serial:number}|null>(null);
 const [casePick,setCasePick]=useState<{id:string;serial:number}|null>(null);
 const [caseWithModel,setCaseWithModel]=useState(false);
 const [quizReview,setQuizReview]=useState<string[]|undefined>(undefined);const [quizExam,setQuizExam]=useState(false);
 const detailTitle=useRef<HTMLHeadingElement>(null);
 const [area,setArea]=useState<string>();
 const [cardTool,setCardTool]=useState<MuscleTool|undefined>(),[muscleNervePreview,setMuscleNervePreview]=useState<MuscleNervePreview>();const inspectionBase=useRef<SceneState|undefined>(undefined);
 const returnLower=useRef<LowerState|undefined>(undefined);
 const returnKnee=useRef<KneeState|undefined>(undefined);
 const returnElbow=useRef<ElbowState|undefined>(undefined);
 const [achillesCase,setAchillesCase]=useState<LowerState|null>(null);
 const [shoulderCase,setShoulderCase]=useState<ShoulderState|null>(null);
 const returnShoulder=useRef<ShoulderState|undefined>(undefined);
 const [atlas,setAtlas]=useState<Atlas|null>(null),[state,setState]=useState(initial),[progress,setProgress]=useState(0),[error,setError]=useState(''),[panel,setPanel]=useState<'layers'|'search'|'study'|'shoulder'|'cases'|'quiz'|'elbow'|'movements'|'knee'|'learning'|'hip'|'ankle'|'hand'|'gait'|'spine'|'practice'|'tendons'|'lab'|'notebook'|'knee-course'|'courses'|'posture'|'breathing'|'flashcards'|'regional-course'|'clinical'|'neuro-exam'|'osce'|'measures'|'reflexes'|'nerve-cards'|'spine-topic'|null>(()=>{if(typeof window==='undefined')return 'study';const lesson=parseWorkspaceRoute(location.hash).lesson;return lesson==='lab'||lesson==='learning'||lesson==='notebook'||lesson==='tendons'||lesson==='knee-course'||lesson==='courses'||lesson==='posture'||lesson==='breathing'||lesson==='flashcards'||lesson==='regional-course'||lesson==='clinical'||lesson==='neuro-exam'||lesson==='osce'||lesson==='measures'||lesson==='reflexes'||lesson==='nerve-cards'||lesson==='spine-topic'?lesson:'study';}),[details,setDetails]=useState(false),[about,setAbout]=useState(false),[tour,setTour]=useState(false),[query,setQuery]=useState(''),[chosen,setChosen]=useState<Concept|null>(null),[nerveSelection,setNerveSelection]=useState<{nerve:Nerve;side:Side;focus:NerveFocus}|null>(null);
 const toolLayout=useModelToolLayout(!!toolsOpen,details);
 const closeModelTool=()=>{document.querySelector<HTMLButtonElement>('.model-toolbar button[aria-expanded=true]')?.focus();setToolsOpen(null);};
 useEffect(()=>{const abort=new AbortController();setProgress(0);setError('');setAtlas(null);setChosen(null);setDetails(false);setState({...initial,visible:DEFAULT_VISIBLE});fetch('/models/atlas.json',{signal:abort.signal}).then(r=>{if(!r.ok)throw new Error('atlas.json '+r.status);return r.json();}).then(data=>setAtlas(data as Atlas)).catch(e=>{if(e.name!=='AbortError'){console.error(e);setError('Anatomi kataloğu yüklenemedi. Bağlantını kontrol edip yeniden dene.');}});return()=>abort.abort();},[catalogAttempt]);
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key==='/'&&!(e.target instanceof HTMLInputElement)&&!(e.target instanceof HTMLTextAreaElement)){e.preventDefault();openSearch();}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[]);
 useEffect(()=>{if(panel!=='quiz'){activeFinding.current=undefined;setState(s=>s.hideNames?{...s,hideNames:false}:s);}},[panel]);
 const clinicalLab=panel==='lab'&&labInitial.labMode==='neuro';
 useEffect(()=>{if(['study','spine','tendons'].includes(panel??'')||panel==='lab'&&!clinicalLab)setWorkspace('atlas');else if(clinicalLab||panel==='clinical'||panel==='reflexes'||panel==='nerve-cards'||panel==='measures')setWorkspace('clinical');else if(['movements','shoulder','elbow','hip','ankle','knee','gait','hand'].includes(panel??''))setWorkspace('movements');else if(['courses','posture','breathing','spine-topic','regional-course','knee-course'].includes(panel??''))setWorkspace('courses');else if(['practice','flashcards','quiz','cases','learning','notebook','neuro-exam','osce'].includes(panel??''))setWorkspace('practice');setAbout(false);},[panel,clinicalLab]);
 useEffect(()=>{if(panel!=='gait'&&!(panel===null&&details))setState(s=>s.gait?{...s,hand:undefined,gait:undefined,reset:s.reset+1}:s);},[panel,details]);
 useEffect(()=>{const close=(event:KeyboardEvent)=>{if(event.key==='Escape'&&toolsOpen){event.preventDefault();event.stopPropagation();setToolsOpen(null);}};window.addEventListener('keydown',close,true);return()=>window.removeEventListener('keydown',close,true);},[toolsOpen]);
 useEffect(()=>{if(about)setToolsOpen(null);},[about]);
 useEffect(()=>{setToolbarOpen(false);},[workspace]);
 const showModelTools=workspace==='atlas'||toolbarOpen||!!toolsOpen;
 const daily=useMemo(()=>dailyStatus(loadDailyPlan(),learning.data),[learning.data,panel,quizReview]),dailyLeft=learning.canWork&&!daily.complete?daily.total-daily.done:0;
 const parts=useMemo(()=>new Map(atlas?.parts.map(p=>[p.id,p])),[atlas]);
 const counts=useMemo(()=>Object.fromEntries(SYSTEMS.map(s=>[s.id,atlas?.parts.filter(p=>p.system===s.id).length??0])),[atlas]);
 const activeSistemler=SYSTEMS.filter(s=>counts[s.id]>0);
 const selectedParts=state.selected.map(id=>parts.get(id)).filter(p=>!!p),selected=selectedParts[0],system=SYSTEMS.find(s=>s.id===selected?.system);
 const selectionMembers=useMemo(()=>atlas?selectionPalette(atlas,state).members:[],[atlas,state.selected,state.gait,state.shoulder,state.elbow,state.knee,state.lower,state.spine,state.trace,state.hideNames]);
 const connective=clinicalStructure(chosen?.name??'');
 const bones=useMemo(()=>chosen&&!connective&&!nerveSelection?bonesIn(chosen.elements.flatMap(id=>parts.get(id)??[])):[],[chosen,connective,nerveSelection,parts]),bone=bones.length===1?bones[0]:undefined;
 /** The bone that is painted for its group, by name. */
 const boneSample=useMemo(()=>{const painted=atlas&&bone?areaParts(atlas,bone.key,sideOf(chosen?.name??'')??'right'):[];return painted.length&&painted.length<boneParts(atlas!,bone!.key,'right').length?bonePartLabel(painted[0]!.name):undefined;},[atlas,bone,chosen]);
 const connectiveSide=atlas?selectedConnectiveSide(atlas,chosen?.elements??[]):'right';
 const attachmentKey=connective&&ATTACHMENTS[connective.key]?connective.key:muscleFor(chosen?.name??'')?.key??muscleGroupFor(chosen?.name??'')?.key??'';
 const tendonContext=useMemo(()=>new Set(atlas?tendonContextParts(atlas,state.selected):[]),[atlas,state.selected]);
 const visibleCount=atlas?.parts.filter(p=>!(state.hidden??[]).includes(p.id)&&(state.isolate?state.selected.includes(p.id):layerShows(state.visible,p)||state.selected.includes(p.id)||tendonContext.has(p.id))).length??0;
 const searchIndex=useMemo(()=>atlas&&panel==='search'?buildSearchIndex(atlas):[],[atlas,panel]);
 const {results,corrected}=useMemo<ReturnType<typeof searchWithCorrection>>(()=>panel==='search'?searchWithCorrection(searchIndex,query):{results:[]},[panel,query,searchIndex]);
 const resultDetails=useMemo(()=>searchRowDetails(results),[results]);
 const openMovementCard=(c:Concept,showMuscles=false)=>{clearMuscleTool();if(!details&&!restoringRoute.current){const route=movementRoute(state);if(route)navigation.current?.write(workspaceHash(route),true);}tendonReturn.current=undefined;activeFinding.current=undefined;returnLower.current=undefined;returnKnee.current=undefined;returnElbow.current=undefined;returnShoulder.current=undefined;setToolsOpen(null);setWorkspace('movements');setNerveSelection(null);setChosen(c);setState(s=>inspectMovement(s,c.elements,showMuscles));setDetails(true);setPanel(null);};
 const choose=(c:Concept,preserveMotion=false)=>{clearMuscleTool();setArea(undefined);if(preserveMotion){openMovementCard(c,true);return;}tendonReturn.current=undefined;activeFinding.current=undefined;setToolsOpen(null);setWorkspace('atlas');if(c.id.startsWith('bone:')){openBone(c.id.slice('bone:'.length));return;}if(c.id.startsWith('clinical-study:')){openConnective(c.id.slice('clinical-study:'.length));return;}if(!c.id.startsWith('clinical-')&&atlas){const structure=clinicalStructure(c.name);if(structure){openConnective(structure.key,sideOf(c.name)??'right');return;}}if(c.id.startsWith('nerve:')){const n=NERVES.find(n=>n.id===c.id.slice(6));if(n)openNerve(n,undefined);return;}setNerveSelection(null);setChosen(c);const connected=atlas?tendonContextParts(atlas,c.elements):[],study=atlas?(thighStudyState(c.name)??(chosen&&thighStudyState(chosen.name)?{visible:DEFAULT_VISIBLE,hidden:[],contextOpacity:.12,explode:0}:undefined)):undefined,camera=muscleCamera(c.elements.flatMap(id=>parts.get(id)??[]));setState(s=>({...s,hideNames:false,trace:false,explode:clinicalStructure(c.name)?0:s.explode,hand:undefined,gait:undefined,spine:undefined,lower:undefined,knee:undefined,elbow:undefined,attachments:undefined,shoulder:undefined,hidden:s.hidden?.filter(id=>!c.elements.includes(id)&&!connected.includes(id)),highlightedSystem:undefined,selected:c.elements,isolate:false,rotate:false,focusSide:undefined,contextOpacity:s.contextOpacity===AUTO_CONTEXT?1:s.contextOpacity,...(camera&&{...camera,contextOpacity:camera.contextOpacity<1?camera.contextOpacity:s.contextOpacity===AUTO_CONTEXT?1:s.contextOpacity}),...study,focus:study||camera?(s.focus??0)+1:s.focus}));setDetails(true);setPanel(null);};
 useEffect(()=>{if(!atlas)return;return registerAtlasTools(atlas,c=>flushSync(()=>choose(c)));},[atlas]);
 const choosePart=(id:string,focus=false)=>{
  if(panel==='clinical'){
   if(clinical.mode==='myotomes'){
    const muscle=clinicalModel?.muscles.find(item=>item.parts.some(part=>part.id===id));
    if(muscle)changeClinical({motorMuscleKey:muscle.key,...(focus?{focus:clinical.focus+1}:{})});
   }
   return;
  }
  if(panel==='quiz'&&activeFinding.current){const finding=atlas&&findingScene(atlas,activeFinding.current);if(activeFindingLocked.current||!finding?.parts.some(p=>p.id===id))return;setFindingPick(p=>({id,questionId:activeFinding.current!,serial:(p?.serial??0)+1}));setState(s=>({...s,selected:[id]}));return;}if(panel==='cases'){setCasePick(p=>({id,serial:(p?.serial??0)+1}));return;}setToolsOpen(null);const p=parts.get(id);if(!p)return;if(p.system==='muscular'&&movementLesson(state)){openMovementCard({id:p.id,name:p.name,elements:[id]});return;}if(p.system==='connective'&&!p.modelRole&&atlas){const structure=clinicalStructure(p.name),side=sideOf(p.name);if(structure&&side&&atlas.parts.some(x=>x.clinicalKey===structure.key&&x.modelRole==='body'&&sideOf(x.name)===side)){openConnective(structure.key,side);return;}}if(state.spine&&spineRegion(p)){setState(s=>selectSpinePart(s,p,focus));setPanel('spine');return;}if(state.knee?.motion&&state.knee.anatomicalMuscles)returnKnee.current={...state.knee,playing:false};if(state.lower?.motion&&state.lower.anatomicalMuscles)returnLower.current={...state.lower,playing:false};if(state.elbow?.motion&&state.elbow.anatomicalMuscles)returnElbow.current={...state.elbow,playing:false};if(state.shoulder?.motion&&state.shoulder.anatomicalMuscles)returnShoulder.current={...state.shoulder,playing:false};const boneKey=p.system==='skeletal'&&!movementLesson(state)?boneFor(p.name)?.key:undefined;if(boneKey&&atlas&&areaParts(atlas,boneKey,sideOf(p.name)).some(x=>x.id===id)){openBone(boneKey,sideOf(p.name));return;}setArea(undefined);const n=p.system==='nervous'?nerveForName(p.name):undefined;setNerveSelection(n?{nerve:n,side:sideOf(p.name),focus:'nerve'}:null);setChosen({id:p.conceptId,name:p.name,elements:[id]});setState(s=>({...s,hand:undefined,gait:undefined,spine:undefined,lower:undefined,knee:undefined,elbow:undefined,attachments:undefined,shoulder:undefined,hidden:s.hidden?.filter(x=>x!==id),highlightedSystem:undefined,contextOpacity:p.system==='nervous'?.1:s.contextOpacity===AUTO_CONTEXT?1:s.contextOpacity,focusSide:undefined,selected:[id],isolate:false,rotate:false,focus:(s.focus??0)+(focus?1:0)}));setDetails(true);setPanel(null);};
 const toggle=(id:SystemId)=>{if(details&&!movementLesson(state)){setState(s=>({...s,visible:s.visible.includes(id)?s.visible.filter(x=>x!==id):[...s.visible,id],highlightedSystem:id==='nervous'?(s.visible.includes(id)?undefined:'nervous'):s.highlightedSystem,hidden:id==='nervous'?s.hidden?.filter(key=>parts.get(key)?.system!=='nervous'):s.hidden}));return;}setPanel('study');setWorkspace('atlas');setNerveSelection(null);setDetails(false);setState(s=>({...toggleLayer(s,id),hidden:id==='nervous'?s.hidden?.filter(key=>parts.get(key)?.system!=='nervous'):s.hidden}));};
 const reset=()=>{returnLower.current=undefined;returnKnee.current=undefined;returnElbow.current=undefined;returnShoulder.current=undefined;setNerveSelection(null);setState(s=>({...initial,visible:DEFAULT_VISIBLE,reset:s.reset+1}));setChosen(null);setDetails(false);setPanel(null);};
 const selectEducation=(name:string,keys:string[],side?:'left'|'right')=>{if(!atlas)return;choose({id:'edu-'+name,name:sidedName(name,side),elements:elementsFor(atlas,keys).filter(id=>onSide(parts.get(id)?.name??'',side))});};
 const openConnective=(key:string,side:ConnectiveSide='right',local=true)=>{
  if(!atlas)return;const item=CLINICAL_STRUCTURES.find(x=>x.key===key);if(!item)return;
  const c=connectiveSelection(atlas,key,side);setAtlasTab('connective');
  choose({id:'clinical-'+side+'-'+key,name:item.name,elements:c.selected});
  setState(s=>({...s,visible:item.modelScope==='context'?['skeletal','muscular']:['skeletal','connective',...(c.context.some(id=>parts.get(id)?.system==='nervous')?['nervous' as const]:[])],selected:c.selected,hidden:local?c.hidden:[],attachments:undefined,explode:0,contextOpacity:.3,view:c.study.view,focus:(s.focus??0)+1}));
 };
 /** A bone opens alone, on one side. A group opens with its painted example; `whole` shows every bone of it in the body. */
 const openBone=(key:string,side?:BoneSide,part?:string,whole=false)=>{
  const item=boneByKey(key);if(!atlas||!item)return;
  const paired=bonePaired(atlas,key),shown=side??boneStartSide(atlas,key),painted=whole?[]:areaParts(atlas,key,shown==='both'?undefined:shown);setAtlasTab('bones');
  choose({id:'bone-'+shown+'-'+key,name:sidedName(boneTitle(item),shown==='both'?undefined:shown),elements:(painted.length?painted:boneParts(atlas,key,shown)).map(p=>p.id)});
  setState(s=>({...s,visible:['skeletal'],hidden:[],explode:0,contextOpacity:.3,view:item.view,isolate:!whole&&!(paired&&shown==='both'),focus:(s.focus??0)+1}));
  setArea(boneAreas(key)?.areas.find(a=>a.key===part)?.key);
 };
 /** From the list the model turns to the area; a tap on the model leaves the camera where it is. */
 const openArea=(key?:string,turn=true)=>{
  if(!bone||!atlas)return;if(!boneAreaState(atlas,bone.key,state.selected)){openBone(bone.key,sideOf(chosen?.name??''),key);return;}
  setArea(key);setDetails(true);setState(s=>({...s,isolate:true,explode:0,rotate:false,focus:(s.focus??0)+(key&&turn||!s.isolate?1:0)}));
 };
 const openConnectiveMotion=()=>{
  if(!connective)return;const study=CONNECTIVE_STUDIES[connective.key];
  if(study.motion==='achilles')changeLower({joint:'ankle',id:'plantarflexion',side:connectiveSide,progress:0,playing:false,motion:true,...CLOSED_MOVEMENT_OPTIONS,anatomicalMuscles:true,achilles:true});
  else if(study.motion==='knee')changeKnee({id:'flexion',side:connectiveSide,progress:0,playing:false,motion:true,...CLOSED_MOVEMENT_OPTIONS,anatomicalMuscles:true,tendons:true});
  else if(study.motion==='elbow-flexion')changeElbow({id:'flexion',side:connectiveSide,progress:0,playing:false,motion:true,...CLOSED_MOVEMENT_OPTIONS,anatomicalMuscles:true,tendons:true});
  else if(study.motion)changeShoulder({id:study.motion,side:connectiveSide,progress:0,playing:false,motion:true,...CLOSED_MOVEMENT_OPTIONS,anatomicalMuscles:true,cuff:true,tendons:true});
 };
 const openNerve=(nerve:Nerve,side:Side,requestedFocus:NerveFocus='nerve')=>{clearMuscleTool();setToolsOpen(null);setWorkspace('atlas');setAtlasTab('nerves');if(!atlas)return;const {selected,visible,view,focus}=nerveStudySelection(atlas,nerve,side,requestedFocus);setNerveSelection({nerve,side,focus});setChosen({id:'nerve-'+nerve.id,name:nerve.name,elements:selected});setState(s=>({...s,focusSide:undefined,hand:undefined,gait:undefined,spine:undefined,highlightedSystem:undefined,contextOpacity:.1,selected,visible,view,focus:(s.focus??0)+1,lower:undefined,knee:undefined,elbow:undefined,attachments:undefined,shoulder:undefined,hidden:[],explode:0,hideNames:false,trace:false,isolate:false,rotate:false}));setDetails(true);setPanel(null);};
 const showNerveTargets=()=>{if(nerveSelection)openNerve(nerveSelection.nerve,nerveSelection.side,'targets');};
 const selectNerveMuscle=(key:string)=>{if(!atlas||!nerveSelection)return;const ids=targetParts(atlas,nerveSelection.nerve,nerveSelection.side).filter(p=>muscleKeyMatches(p.name,key)).map(p=>p.id);choose({id:'edu-'+key,name:sidedName(key,nerveSelection.side),elements:ids});setState(s=>({...s,focus:(s.focus??0)+1}));};
 const wholeBody=()=>setState(s=>({...s,isolate:false,explode:0,rotate:false,reset:s.reset+1}));
 const showCaseExercise=(ex:Exercise,t:number)=>{if(!ex.motion)return;const m=ex.motion;setToolsOpen(null);setState(s=>({...s,hand:undefined,gait:undefined,spine:undefined,attachments:undefined,elbow:m.joint==='elbow'?{id:m.id as ElbowState['id'],side:'right',motion:true,progress:t*65,playing:false,...CLOSED_MOVEMENT_OPTIONS,anatomicalMuscles:true}:undefined,knee:m.joint==='knee'?{id:m.id as KneeState['id'],side:'right',motion:true,progress:t*65,playing:false,...CLOSED_MOVEMENT_OPTIONS,anatomicalMuscles:true}:undefined,shoulder:m.joint==='shoulder'?{id:m.id as ShoulderState['id'],side:'right',motion:true,anatomicalMuscles:true,progress:t*65,playing:false,plane:false,antagonists:true}:undefined,lower:m.joint==='hip'||m.joint==='ankle'?{joint:m.joint,id:m.id,side:'right',motion:true,anatomicalMuscles:true,progress:t*70,playing:false,plane:false,antagonists:true}:undefined,visible:DEFAULT_VISIBLE,selected:[],hidden:[],isolate:false,explode:0,contextOpacity:1,view:m.joint==='ankle'?'side':'three-quarter',reset:s.reset+(s.shoulder?.id===m.id||s.lower?.id===m.id||s.elbow?.id===m.id||s.knee?.id===m.id?0:1)}));};
 const changeShoulder=(value:ShoulderState)=>{if(!atlas)return;value=movementOptions(value,state.shoulder);if(state.shoulder&&(state.shoulder.id!==value.id||state.shoulder.side!==value.side))value={...value,progress:0,playing:false};const move=SHOULDER_MOVES.find(m=>m.id===value.id)!;const roles=shoulderRoles(atlas,move,value.side);const ids=[...roles.agonists,...(value.antagonists!==false?roles.antagonists:[])];setDetails(false);setNerveSelection(null);setChosen(null);setState(s=>({...s,hand:undefined,gait:undefined,spine:undefined,lower:undefined,knee:undefined,elbow:undefined,attachments:undefined,shoulder:value,selected:value.motion?[]:ids,hidden:[],visible:DEFAULT_VISIBLE,isolate:false,explode:0,rotate:false,contextOpacity:.18,view:'three-quarter',reset:s.reset+(s.shoulder?.id===value.id&&s.shoulder?.side===value.side?0:1)}));setPanel('shoulder');};
 const showAttachments=(value:AttachmentState|undefined)=>{if(!atlas)return;let selection=value&&connective?connectiveSelection(atlas,connective.key,value.side).selected:chosen?.elements??[];if(value&&!connective&&chosen){const group=MUSCLE_GROUPS[value.key as keyof typeof MUSCLE_GROUPS],muscle=muscleFor(chosen.name);if(group||muscle){selection=elementsFor(atlas,group?.keys??[muscle!.key]).filter(id=>!sideOf(parts.get(id)?.name??'')||sideOf(parts.get(id)?.name??'')===value.side);setChosen({...chosen,name:sidedName(group?.name??muscle!.name,value.side),elements:selection});}}if(value&&connective&&value.side!==connectiveSide)openConnective(connective.key,value.side,!!state.hidden?.length);setState(s=>({...s,hand:undefined,gait:undefined,spine:undefined,lower:undefined,knee:undefined,elbow:undefined,attachments:value,shoulder:undefined,selected:value?[...new Set([...selection.filter(id=>!sideOf(parts.get(id)?.name??'')||sideOf(parts.get(id)?.name??'')===value.side),...attachmentTargets(atlas,value).map(t=>t.boneId)])]:(chosen?.elements??[]),visible:DEFAULT_VISIBLE,hidden:connective?s.hidden?.filter(id=>!selection.includes(id)&&!attachmentTargets(atlas,value??{key:connective.key,side:connectiveSide,mode:'both'}).some(t=>t.boneId===id)):[],contextOpacity:value?.mode? .12:muscleGroupFor(chosen?.name??'')? .28:1,explode:0,isolate:muscleGroupFor(chosen?.name??'')?s.isolate:false,rotate:false,focus:(s.focus??0)+1}));};
 const clearMuscleTool=()=>{inspectionBase.current=undefined;setCardTool(undefined);setMuscleNervePreview(undefined);};
 const previewMuscleNerve=(nerve:Nerve,side:Side,requested:NerveFocus)=>{if(!atlas||!chosen)return;if(!inspectionBase.current)inspectionBase.current=state;const preview=nerveStudySelection(atlas,nerve,side,requested);setMuscleNervePreview({id:nerve.id,side,focus:preview.focus});setState(s=>({...s,hand:undefined,gait:undefined,lower:undefined,knee:undefined,elbow:undefined,shoulder:undefined,attachments:undefined,spine:undefined,selected:[...new Set([...chosen.elements,...preview.selected])],visible:preview.visible,hidden:[],highlightedSystem:undefined,contextOpacity:.12,explode:0,isolate:false,rotate:false,focus:(s.focus??0)+1}));};
 const changeMuscleTool=(next:MuscleTool|undefined)=>{if(!atlas)return;if(next&&!inspectionBase.current)inspectionBase.current=state;if(!next){const base=inspectionBase.current;clearMuscleTool();if(base)setState(s=>({...base,selected:chosen?.elements??base.selected,focus:(s.focus??0)+1,attachments:undefined}));else showAttachments(undefined);return;}setCardTool(next);if(next==='attachments'){setMuscleNervePreview(undefined);showAttachments({key:attachmentKey,side:sideOf(chosen?.name??'')??'right',mode:'both'});}else{const nerve=nervesForMuscle(chosen?.name??'')[0];if(nerve)previewMuscleNerve(nerve,sideOf(chosen?.name??'')??'right','nerve');}};
 useEffect(()=>{if(!details||!muscleFor(chosen?.name??'')){clearMuscleTool();return;}if(state.attachments?.key===muscleFor(chosen?.name??'')?.key&&!cardTool)setCardTool('attachments');},[chosen?.id,details]);
 const showStudySelection=(ids:string[],findingId?:string,pickedId?:string,locked=false)=>{const previous=activeFinding.current;activeFinding.current=findingId;activeFindingLocked.current=locked;const finding=atlas&&findingId?findingScene(atlas,findingId):undefined;if(finding){if(previous===findingId){setState(s=>({...s,selected:pickedId&&finding.parts.some(p=>p.id===pickedId)?[pickedId]:finding.candidateIds}));return;}setChosen(null);setDetails(false);setNerveSelection(null);setState(s=>({...s,hand:undefined,gait:undefined,spine:undefined,lower:undefined,knee:undefined,elbow:undefined,attachments:undefined,shoulder:undefined,selected:pickedId&&finding.parts.some(p=>p.id===pickedId)?[pickedId]:finding.candidateIds,hidden:finding.hidden,visible:['skeletal','muscular','connective','nervous'],contextOpacity:.18,isolate:false,explode:0,rotate:false,hideNames:true,view:finding.view,focusSide:undefined,focus:(s.focus??0)+1}));return;}const camera=muscleCamera(ids.flatMap(id=>parts.get(id)??[]));setChosen(null);setDetails(false);setNerveSelection(null);setState(s=>({...s,focusSide:camera?.focusSide,view:camera?.view??(ids.length||panel==='cases'?s.view:initial.view),hand:undefined,gait:undefined,spine:undefined,lower:undefined,knee:undefined,elbow:undefined,attachments:undefined,shoulder:undefined,selected:ids,hidden:[],hideNames:false,visible:panel==='cases'?s.visible:DEFAULT_VISIBLE,contextOpacity:ids.length?.16:1,isolate:false,explode:0,rotate:false,focus:(s.focus??0)+(ids.length?1:0)}));};
 const openAchillesStudy=(kind:'tendon'|'attachments')=>{
  if(!atlas||!state.lower)return;const back={...state.lower,playing:false};returnLower.current=back;returnShoulder.current=undefined;returnKnee.current=undefined;returnElbow.current=undefined;
  const tendon=achillesParts(atlas,back.side).find(p=>p.system==='connective');if(!tendon)return;choose({id:tendon.id,name:tendon.name,elements:[tendon.id]});
  const attachments:AttachmentState|undefined=kind==='attachments'?{key:'calcaneal tendon',side:back.side,mode:'insertion'}:undefined;
  setState(s=>({...s,attachments,selected:[tendon.id,...(attachments?attachmentTargets(atlas,attachments).map(t=>t.boneId):[])],visible:['skeletal','connective'],hidden:[],explode:0,contextOpacity:.15,view:'back',focus:(s.focus??0)+1,reset:s.reset+1}));
 };
 const openShoulderStudy=(key:CuffKey,kind:'muscle'|'tendon'|'attachments')=>{
  if(!atlas||!state.shoulder)return;const back={...state.shoulder,playing:false},entry=CUFF.find(c=>c.key===key)!;returnShoulder.current=back;returnLower.current=undefined;returnElbow.current=undefined;returnKnee.current=undefined;
  const selected=cuffParts(atlas,back.side,key).filter(p=>p.system===(kind==='tendon'?'connective':'muscular'));if(!selected.length)return;
  choose({id:selected[0].id,name:selected[0].name,elements:selected.map(p=>p.id)});
  const attachments:AttachmentState|undefined=kind==='attachments'?{key,side:back.side,mode:'both'}:undefined;
  setState(s=>({...s,explode:0,attachments,selected:[...selected.map(p=>p.id),...(attachments?attachmentTargets(atlas,attachments).map(t=>t.boneId):[])],hidden:[],visible:DEFAULT_VISIBLE,contextOpacity:.12,view:key==='subscapularis'?'front':'back',focus:(s.focus??0)+1,reset:s.reset+1}));
 };
 const openStudyMode=(mode:'study'|'cases'|'quiz'|'elbow'|'movements'|'learning'|'gait'|'practice'|'tendons'|'lab'|'notebook'|'knee-course'|'courses'|'posture'|'breathing'|'flashcards'|'regional-course')=>{if(mode!=='quiz'&&mode!=='tendons')tendonReturn.current=undefined;setConnectiveCase(null);setAchillesCase(null);setShoulderCase(null);if(mode==='quiz'){setQuizExam(false);setQuizReview(undefined);setQuizMuscle(undefined);setQuizTendon(undefined);setQuizFinding(undefined);}if(mode==='cases'){setLinkedCase(undefined);setActiveCase(undefined);}if(mode==='learning')setLearningView('overview');if(mode==='knee-course'||mode==='regional-course'){setCourseStep(undefined);setCourseMotion(undefined);setCourseSide(undefined);}returnLower.current=undefined;returnKnee.current=undefined;returnShoulder.current=undefined;returnElbow.current=undefined;showStudySelection([]);setState(s=>({...s,reset:s.reset+1}));setPanel(mode);};
 const changeHand=(value:HandState)=>{if(!atlas)return;clearMuscleTool();const changed=state.hand&&(state.hand.id!==value.id||state.hand.side!==value.side);if(changed)value={...value,progress:0,playing:false};const context=handContextParts(atlas,value.side),soft=handSoftParts(atlas,value),visible=new Set([...context,...soft].map(p=>p.id));setDetails(false);setChosen(null);setNerveSelection(null);setPanel('hand');setState(s=>({...s,gait:undefined,spine:undefined,lower:undefined,knee:undefined,elbow:undefined,shoulder:undefined,attachments:undefined,hand:value,selected:context.filter(p=>handBone(p,value.side)).map(p=>p.id),visible:DEFAULT_VISIBLE,hidden:atlas.parts.filter(p=>!visible.has(p.id)).map(p=>p.id),isolate:false,explode:0,rotate:false,contextOpacity:1,view:'front',focus:(s.focus??0)+(changed||!s.hand?1:0),reset:s.reset}));};
 const changeElbow=(value:ElbowState)=>{if(!atlas)return;value=movementOptions(value,state.elbow);setDetails(false);setChosen(null);setNerveSelection(null);setPanel('elbow');setState(s=>({...s,hand:undefined,gait:undefined,spine:undefined,lower:undefined,knee:undefined,elbow:value,attachments:undefined,shoulder:undefined,selected:value.motion?[]:elbowMuscles(atlas,value),visible:DEFAULT_VISIBLE,hidden:[],isolate:false,explode:0,rotate:false,contextOpacity:value.motion?1:.16,reset:s.reset+(s.elbow?0:1)}));};
 const changeLower=(value:LowerState)=>{if(!atlas)return;value=movementOptions(value,state.lower);const roles=lowerRoles(atlas,value);setDetails(false);setChosen(null);setNerveSelection(null);setPanel(value.joint);setState(s=>({...s,hand:undefined,gait:undefined,spine:undefined,lower:value,knee:undefined,elbow:undefined,shoulder:undefined,attachments:undefined,selected:value.motion?[]:[...roles.agonists,...(value.antagonists?roles.antagonists:[])],visible:DEFAULT_VISIBLE,hidden:[],isolate:false,explode:0,rotate:false,contextOpacity:value.motion?1:.16,view:value.joint==='ankle'?'side':'three-quarter',reset:s.reset+(s.lower?.joint===value.joint&&s.lower?.side===value.side?0:1)}));};
 const changeKnee=(value:KneeState)=>{if(!atlas)return;value=movementOptions(value,state.knee);const roles=kneeRoles(atlas,value);setDetails(false);setChosen(null);setNerveSelection(null);setPanel('knee');setState(s=>({...s,hand:undefined,gait:undefined,spine:undefined,lower:undefined,knee:value,elbow:undefined,shoulder:undefined,attachments:undefined,selected:value.motion?[]:[...roles.agonists,...(value.antagonists?roles.antagonists:[])],visible:DEFAULT_VISIBLE,hidden:[],isolate:false,explode:0,rotate:false,contextOpacity:value.motion?1:.16,view:'side',reset:s.reset+(s.knee?.side===value.side?0:1)}));};
 const openMuscleLesson=(link:MuscleLesson)=>{const side=nerveSelection?.side??sideOf(chosen?.name??'')??'right';if(link.lesson==='regional-course'){openStudyMode('regional-course');setRegionalId(link.id);setCourseStep('motion');setCourseMotion(link.stop);setCourseSide(side);}else if(link.lesson==='hand')changeHand({id:link.id,side,digit:'all',motion:true,progress:0,playing:false,...CLOSED_MOVEMENT_OPTIONS});else if(link.lesson==='hip'||link.lesson==='ankle')changeLower({joint:link.lesson,id:link.id,side,motion:true,progress:0,playing:false,...CLOSED_MOVEMENT_OPTIONS});else if(link.lesson==='shoulder')changeShoulder({id:link.id as ShoulderState['id'],side,motion:true,progress:0,playing:false,...CLOSED_MOVEMENT_OPTIONS});else if(link.lesson==='elbow')changeElbow({id:link.id as ElbowState['id'],side,motion:true,progress:0,playing:false,...CLOSED_MOVEMENT_OPTIONS});else changeKnee({id:link.id as KneeState['id'],side,motion:true,progress:0,playing:false,...CLOSED_MOVEMENT_OPTIONS});};
 const closeShoulder=()=>{setPanel('movements');setState(s=>({...s,hand:undefined,gait:undefined,spine:undefined,lower:undefined,knee:undefined,elbow:undefined,attachments:undefined,shoulder:undefined,selected:[],contextOpacity:1}));};
 function openSearch(){
  searchReturn.current=location.hash||'#atlas';
  setDetails(false);setAbout(false);setToolsOpen(null);
  setState(s=>({...s,hand:undefined,gait:undefined,spine:undefined,lower:undefined,knee:undefined,elbow:undefined,attachments:undefined,shoulder:undefined}));
  setPanel('search');
 }
 const activeNav=workspace;
 const navProps=(key:string)=>({'aria-current':activeNav===key?'page' as const:undefined});
 const showLayers=(visible:SystemId[])=>{if(details&&!movementLesson(state)){setState(s=>({...s,visible,highlightedSystem:undefined}));return;}setWorkspace('atlas');setPanel('study');setDetails(false);setNerveSelection(null);setState(s=>({...s,hand:undefined,gait:undefined,spine:undefined,shoulder:undefined,elbow:undefined,knee:undefined,lower:undefined,attachments:undefined,selected:[],isolate:false,explode:0,visible,highlightedSystem:undefined}));};
 const navigateWorkspace=(next:typeof workspace)=>{
  const lesson=next==='atlas'?'study':next;
  if(!atlas||lesson==='clinical'){const hash=workspaceHash({lesson});if(location.hash===hash)navigation.current?.restore(hash);else location.hash=hash;return;}
  setAbout(false);setToolsOpen(null);setWorkspace(next);openStudyMode(lesson);
 };
 const openSpine=(region?:SpineRegion,level?:string)=>{if(!atlas)return;const bone=level?atlas.parts.find(p=>vertebraLabel(p)?.code===level):undefined;setDetails(false);setChosen(null);setNerveSelection(null);setState(s=>bone?selectSpinePart(spineState(s,atlas,spineRegion(bone)),bone):spineState(s,atlas,region));setPanel('spine');};
 const openLesson=(lesson:'shoulder'|'elbow'|'cases'|'quiz'|'study'|'movements'|'knee'|'learning'|'hip'|'ankle'|'hand'|'gait'|'latissimus'|'spine'|'tendons'|'lab'|'notebook'|'knee-course'|'courses'|'posture'|'breathing'|'flashcards'|'regional-course')=>{if(lesson==='spine'){openSpine();return;}if(lesson==='latissimus'){selectEducation('M. latissimus dorsi',['latissimus dorsi']);return;}if(lesson==='hand')changeHand({id:'wrist-flexion',side:'right',digit:'all',progress:0,playing:false,motion:true,...CLOSED_MOVEMENT_OPTIONS});else if(lesson==='hip'||lesson==='ankle')changeLower({joint:lesson,id:lesson==='hip'?'flexion':'dorsiflexion',side:'right',progress:0,playing:false,motion:true,...CLOSED_MOVEMENT_OPTIONS});else if(lesson==='shoulder')changeShoulder({id:'abduction',side:'right',progress:0,motion:true,playing:false,...CLOSED_MOVEMENT_OPTIONS});else if(lesson==='elbow')changeElbow({id:'flexion',side:'right',progress:0,playing:false,motion:true,...CLOSED_MOVEMENT_OPTIONS});else if(lesson==='knee')changeKnee({id:'flexion',side:'right',progress:0,playing:false,motion:true,...CLOSED_MOVEMENT_OPTIONS});else openStudyMode(lesson);};
 useEffect(()=>{
  if(!atlas)return;let frame=0;navigation.current??=new WorkspaceHistory(window);
  // A window over the page only matters to the arrow where it is otherwise off; drawing the whole page again can be slow.
  const refreshArrow=()=>{if(!parentWorkspaceRoute(parseWorkspaceRoute(location.hash)))setHistoryTick(v=>v+1);};
  const restore=(event?:Event)=>{
   if(event&&navigation.current!.handleLayer(event.type)){refreshArrow();return;}
   settling.current=true;
   navigation.current!.adopt(event?.type);setHistoryTick(v=>v+1);setRouteTick(v=>v+1);
   restoringRoute.current=true;const route=parseWorkspaceRoute(location.hash);lastRouteIdentity.current=routeIdentity(route);
   if(route.lesson==='clinical'||route.lesson==='neuro-exam'||route.lesson==='osce'||route.lesson==='measures'||route.lesson==='reflexes'||route.lesson==='nerve-cards'||route.lesson==='spine-topic'){
    setStudyVariant(route.compare);
    showStudySelection([]);setToolsOpen(null);setAbout(false);
    if(route.lesson==='clinical'){
     if(route.compare)setDermatome3D(false);
     const mode=route.clinicalMode??'tests', side=route.side??defaultClinical.side;
     const rootList=mode==='myotomes'?clinicalLevels:sensoryLevels;
     const levelId=rootList.find(level=>level.id===route.clinicalLevel)?.id??defaultClinical.levelId;
     const test=clinicalTests.find(item=>item.id===route.clinicalTest);
     const region=test?.region??(clinicalRegions.find(item=>item===route.region)??'');
     if(mode==='tests'){
      setClinical(updateClinicalTests(atlas,defaultClinical,{region,testId:test?.id,side}));
     }else{
      const muscle=mode==='myotomes'&&route.clinicalMuscle?myotomeMuscles(atlas,levelId,side).find(item=>item.key===route.clinicalMuscle):undefined;
      const next={...defaultClinical,mode,side,levelId,motorMuscleKey:muscle?.key,showRelatedMotorMuscles:!!muscle&&!muscle.primary};
      const point=mode==='dermatomes'?clinicalPresentation(atlas,next).focusPin:undefined;
      const back=mode==='myotomes'?['C2','C7','S1','S2','S3','S4–5'].includes(levelId):!!point&&point.normal[2]<0;
      setClinical({...next,view:back?'back':'front',focus:mode==='myotomes'||point&&Math.abs(point.normal[2])<.5?1:0});
     }
     setState(s=>({...s,reset:s.reset+1}));
    }
    setPanel(route.lesson);
    cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{restoringRoute.current=false;setHistoryTick(v=>v+1);});
    return;
   }
   setAtlasTab(route.tab??'muscles');setAtlasRegion(route.region&&route.region in STUDY_REGIONS?route.region:'all');setToolsOpen(null);setAbout(false);
   if(route.lesson==='practice')openStudyMode('practice');else if(route.lesson==='spine')openSpine(undefined,route.concept);else openLesson(route.lesson);
   const side=route.side??'right',position=route.progress??0,cardInMotion=['shoulder','elbow','knee','hip','ankle','hand','gait'].includes(route.lesson),layers=new Set(route.motionLayers),motionOptions={...CLOSED_MOVEMENT_OPTIONS,...Object.fromEntries([...layers].filter(key=>key!=='slow'&&key!=='fast').map(key=>[key,true])),anatomicalMuscles:!!route.motionMuscles||cardInMotion&&!!(route.muscle||route.concept)};
   if(route.lesson==='knee-course'||route.lesson==='regional-course')setCourseStep(route.courseStep);if(route.lesson==='regional-course'&&route.courseId){setRegionalId(route.courseId);setCourseMotion(route.courseMotion);setCourseSide(route.side);}
   if(route.lesson==='learning')setLearningView(route.learningView==='favorites'?'favorites':'overview');if(route.lesson==='lab'){setLabStructure(route.structure);setLabInitial(route);setLabSettings(route);}if(route.trace)setState(s=>({...s,trace:true}));
   if(route.lesson==='gait'){setGaitInitial(position);setState(s=>({...s,gait:{progress:position,playing:false,speed:layers.has('slow')?.5:layers.has('fast')?2:1,muscles:!!route.motionMuscles||!!(route.muscle||route.concept),plane:layers.has('plane')},view:'side'}));}
   if(route.lesson==='hand')changeHand({id:HAND_MOVES.some(m=>m.id===route.motion)?route.motion as HandState['id']:'wrist-flexion',side,digit:route.handDigit??'all',progress:position,playing:false,motion:true,...motionOptions});
   else if(route.lesson==='shoulder'&&SHOULDER_MOVES.some(m=>m.id===route.motion))changeShoulder({id:route.motion as ShoulderState['id'],side,progress:position,playing:false,motion:true,...motionOptions});
   else if(route.lesson==='elbow'&&ELBOW_MOVES.some(m=>m.id===route.motion))changeElbow({id:route.motion as ElbowState['id'],side,progress:position,playing:false,motion:true,...motionOptions,...(route.tendons?{anatomicalMuscles:true,tendons:true}:{})});
   else if(route.lesson==='knee'&&KNEE_MOVES.some(m=>m.id===route.motion))changeKnee({id:route.motion as KneeState['id'],side,progress:position,playing:false,motion:true,...motionOptions,...(route.tendons?{anatomicalMuscles:true,tendons:true}:{})});
   else if((route.lesson==='hip'||route.lesson==='ankle')&&LOWER_MOVES.some(m=>m.joint===route.lesson&&m.id===route.motion))changeLower({joint:route.lesson,id:route.motion!,side,progress:position,playing:false,motion:true,...motionOptions});
   if(route.muscle){const m=MUSCLES.find(m=>m.key===route.muscle),g=MUSCLE_GROUPS[route.muscle as keyof typeof MUSCLE_GROUPS];if(m||g){const keys=m?[m.key]:g.keys;const elements=elementsFor(atlas,keys).filter(id=>onSide(atlas.parts.find(p=>p.id===id)?.name??'',route.side));choose({id:'edu-'+route.muscle,name:sidedName(m?.name??g.name,route.side),elements},cardInMotion);}}
   else if(route.lesson==='study'&&route.structure&&CLINICAL_STRUCTURES.some(x=>x.key===route.structure))openConnective(route.structure,side);
   else if(route.lesson==='study'&&route.bone&&boneByKey(route.bone))openBone(route.bone,route.side??'both',route.area);
   else if(route.nerve){const n=NERVES.find(n=>n.id===route.nerve);if(n)openNerve(n,route.side,route.nerveFocus==='targets'?'targets':'nerve');}
   else if(route.concept&&route.lesson!=='spine'){const concept=atlas.concepts.find(c=>c.id===route.concept),part=atlas.parts.find(p=>p.id===route.concept);if(part)choose({id:part.id,name:part.name,elements:[part.id]},cardInMotion);else if(concept)choose(concept,cardInMotion);}
   const attachmentKey=route.structure??route.muscle;
   if(route.attachment&&attachmentKey&&ATTACHMENTS[attachmentKey]){const value:AttachmentState={key:attachmentKey,side,mode:route.attachment};const ids=attachmentTargets(atlas,value).map(t=>t.boneId);setState(s=>({...s,attachments:value,selected:[...new Set([...s.selected,...ids])],hidden:s.hidden?.filter(id=>!ids.includes(id)),visible:DEFAULT_VISIBLE,contextOpacity:.12,focus:(s.focus??0)+1}));}
   if(route.isolate&&!cardInMotion)setState(s=>({...s,isolate:true,explode:0}));
   if(route.lesson==='cases'){const id=CASE_JOURNEYS.some(c=>c.id===route.caseId)?route.caseId:undefined;setLinkedCase(id);setActiveCase(id);setLinkedMode(route.mode??'learn');setActiveCaseMode(route.mode??'learn');}
   if(route.lesson==='quiz'){const target=route.quizTendon&&tendonQuestionIds(route.quizTendon).length?route.quizTendon:route.quizFinding&&findingIds(route.quizFinding).length?route.quizFinding:undefined;tendonReturn.current=target?{key:target,side}:undefined;setQuizExam(route.mode==='exam');setQuizMuscle(MUSCLES.some(m=>m.key===route.quizMuscle)?route.quizMuscle:undefined);setQuizTendon(route.quizTendon&&tendonQuestionIds(route.quizTendon).length?route.quizTendon:undefined);setQuizFinding(route.quizFinding&&findingIds(route.quizFinding).length?route.quizFinding:undefined);}
    if(route.lesson==='tendons'){const pair=TENDON_COMPARISONS.find(p=>p.id===route.compare)??TENDON_COMPARISONS[0];const converted:WorkspaceRoute={lesson:'lab',structure:route.structure??pair.sides[0].route.structure,side,labMode:'clinical',clinicalPair:pair.id};setPanel('lab');setLabStructure(converted.structure);setLabInitial(converted);setLabSettings(converted);lastRouteIdentity.current=routeIdentity(converted);navigation.current!.write(workspaceHash(converted),true);}
   cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{restoringRoute.current=false;setHistoryTick(v=>v+1);});
  };
  restore();window.addEventListener('hashchange',restore);window.addEventListener('popstate',restore);
  const unwatch=watchBackLayers(()=>{navigation.current!.syncLayers();refreshArrow();});
  // A link inside an open window takes the window's step instead of adding one above it.
  const follow=(event:MouseEvent)=>{const hash=(event.target as Element|null)?.closest?.('a[href^="#"]')?.getAttribute('href');if(!hash||!backLayers.length||event.defaultPrevented||event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||document.getElementById(hash.slice(1)))return;event.preventDefault();navigation.current!.open(hash);};
  window.addEventListener('click',follow);
  // Pressing a button outside a window can already close it; the click that follows must not count as another step.
  const press=()=>{pressedOver.current=navigation.current?.openWindows??0;};window.addEventListener('pointerdown',press,true);
  return()=>{unwatch();window.removeEventListener('click',follow);window.removeEventListener('pointerdown',press,true);cancelAnimationFrame(frame);window.removeEventListener('hashchange',restore);window.removeEventListener('popstate',restore);};
 },[atlas]);
 const routeScene=inspectionBase.current??state;
 const activeMovement=movementLesson(routeScene);
 const currentRoute:WorkspaceRoute={lesson:details?(activeMovement??'study'):panel==='search'||panel==='layers'||!panel?(workspace==='atlas'?'study':workspace==='movements'?'movements':workspace==='clinical'?'clinical':workspace==='courses'?'courses':'practice'):panel==='practice'?'practice':panel as WorkspaceRoute['lesson']};
 if(currentRoute.lesson==='knee-course'||currentRoute.lesson==='regional-course')currentRoute.courseStep=courseStep;if(currentRoute.lesson==='regional-course'){currentRoute.courseId=regionalId;currentRoute.courseMotion=courseMotion;currentRoute.side=courseSide;}
 if(['osce','neuro-exam','measures','reflexes','nerve-cards','spine-topic'].includes(currentRoute.lesson))currentRoute.compare=studyVariant;
 if(currentRoute.lesson==='clinical'){
  currentRoute.clinicalMode=clinical.mode;
  currentRoute.side=clinical.side===defaultClinical.side?undefined:clinical.side;
  if(clinical.mode==='tests'){currentRoute.region=clinical.region;currentRoute.clinicalTest=clinical.testId;}
  else{currentRoute.clinicalLevel=clinical.levelId===defaultClinical.levelId?undefined:clinical.levelId;currentRoute.clinicalMuscle=clinical.motorMuscleKey;if(clinical.mode==='dermatomes'&&!dermatome3D)currentRoute.compare=mapVariant(parseMapState(studyVariant));}
 }
 if(currentRoute.lesson==='spine'&&state.selected.length===1&&parts.has(state.selected[0]))currentRoute.concept=vertebraLabel(parts.get(state.selected[0])!)?.code;
 if(currentRoute.lesson==='study'){currentRoute.tab=atlasTab;currentRoute.region=atlasRegion;}
 if(details&&chosen){const m=muscleFor(chosen.name),g=muscleGroupFor(chosen.name);if(connective){currentRoute.structure=connective.key;currentRoute.side=connectiveSide;}else if(nerveSelection){currentRoute.nerve=nerveSelection.nerve.id;currentRoute.side=nerveSelection.side;if(nerveSelection.focus==='targets')currentRoute.nerveFocus='targets';}else if(activeMovement&&parts.has(chosen.id)){currentRoute.concept=chosen.id;currentRoute.side=sideOf(chosen.name);}else if(m||g){currentRoute.muscle=m?.key??g!.key;currentRoute.side=sideOf(chosen.name);}else if(bone&&chosen.id.startsWith('bone-')){currentRoute.bone=bone.key;currentRoute.side=sideOf(chosen.name);if(area)currentRoute.area=area;}else currentRoute.concept=chosen.id;}
 if(details&&state.isolate)currentRoute.isolate=true;
 if(details&&state.attachments){currentRoute.attachment=state.attachments.mode;currentRoute.side=state.attachments.side;}
 const motion=routeScene.hand??routeScene.shoulder??routeScene.elbow??routeScene.knee??routeScene.lower;
 if(motion&&['shoulder','elbow','knee','hip','ankle','hand'].includes(currentRoute.lesson)){currentRoute.motion=motion.id;currentRoute.side=motion.side;currentRoute.progress=motion.progress;}
 if(currentRoute.lesson==='knee'&&state.knee?.tendons||currentRoute.lesson==='elbow'&&state.elbow?.tendons)currentRoute.tendons=true;
 if(currentRoute.lesson==='gait')currentRoute.progress=routeScene.gait?.progress??gaitInitial;
 if(activeMovement)currentRoute.motionLayers=movementRoute(routeScene)?.motionLayers;
 if(activeMovement&&(motion?.anatomicalMuscles||routeScene.gait?.muscles))currentRoute.motionMuscles=true;
 if(currentRoute.lesson==='cases'){currentRoute.caseId=activeCase;currentRoute.mode=activeCaseMode;}
 if(currentRoute.lesson==='quiz'){if(quizExam&&!quizReview)currentRoute.mode='exam';currentRoute.quizMuscle=quizReview||quizTendon||quizFinding?undefined:quizMuscle;currentRoute.quizTendon=quizReview||quizFinding?undefined:quizTendon;currentRoute.quizFinding=quizReview?undefined:quizFinding;if((quizTendon||quizFinding)&&!quizReview)currentRoute.side=tendonReturn.current?.side;}
 if(currentRoute.lesson==='learning'&&learningView==='favorites')currentRoute.learningView='favorites';if(details&&state.trace)currentRoute.trace=true;if(currentRoute.lesson==='lab'){Object.assign(currentRoute,labSettings);currentRoute.lesson='lab';currentRoute.structure=labSettings.labMode==='neuro'?undefined:labSettings.structure??labStructure;}
 if(currentRoute.lesson==='hand')currentRoute.handDigit=routeScene.hand?.digit;
 const routeHash=workspaceHash(currentRoute),identity=routeIdentity(currentRoute);
 useEffect(()=>{
  if(!atlas||restoringRoute.current||panel==='search')return;
  if(location.hash===routeHash)settling.current=false;
  // The first write after arriving only completes the address (#omuz → its first movement); as a step of its own it would trap the back button.
  // A course fills in its step and place just after opening; that belongs to the same step too (completing names the course).
  const write=()=>{lastRouteIdentity.current=identity;const settle=settling.current;settling.current=false;if(location.hash===routeHash)return;const from=parseWorkspaceRoute(location.hash),course=currentRoute.lesson+(currentRoute.courseId??''),completes=completing.current===course&&from.lesson+(from.courseId??'')===course;if(completes)completing.current='';navigation.current!.write(routeHash,settle||completes||navigationIdentity(from)===navigationIdentity(currentRoute));setHistoryTick(v=>v+1);};
  if(identity!==lastRouteIdentity.current){write();return;}
  const timer=setTimeout(write,180);return()=>clearTimeout(timer);
 },[atlas,routeHash,identity,routeTick,historyTick,panel]);
 const documentTitle=panel==='search'?'Ara · Fizyo Atlas':pageTitle(atlas?currentRoute:parseWorkspaceRoute(typeof window==='undefined'?'':location.hash),chosen?.name);
 useEffect(()=>{document.title=documentTitle;},[documentTitle]);
 const selectMovementMuscle=(key:string)=>{if(!atlas)return;const side=(state.hand??state.shoulder??state.elbow??state.knee??state.lower)?.side;const elements=elementsFor(atlas,[key]).filter(id=>!side||sideOf(parts.get(id)?.name??'')===side);choose({id:'edu-'+key,name:(side?(side==='left'?'Left ':'Right '):'')+key,elements},true);};
 const dismissDetails=()=>{if(inspectionBase.current){setState(inspectionBase.current);clearMuscleTool();}setToolsOpen(null);if(activeMovement)navigation.current?.back(currentRoute,true);else setDetails(false);};
 const goBack=()=>{if(navigation.current){navigation.current.back(currentRoute);return;}if(about){setAbout(false);return;}if(toolsOpen){setToolsOpen(null);return;}if(panel==='search')setPanel('study');};
 useBackLayer(panel==='search',()=>{if(navigation.current)navigation.current.restore(searchReturn.current);else setPanel('study');});
 useBackLayer(!!toolsOpen,()=>setToolsOpen(null));useBackLayer(about,()=>setAbout(false));useBackLayer(tour,()=>setTour(false));
 const closedByPress=()=>{const had=pressedOver.current;pressedOver.current=0;return had>(navigation.current?.openWindows??0);};
 const canGoBack=!!atlas&&(about||!!toolsOpen||panel==='search'||navigation.current?.hasPrevious||!!parentWorkspaceRoute(currentRoute));
 const shareLink=async()=>{try{await navigator.clipboard.writeText(location.href);setShareStatus('Bağlantı kopyalandı.');}catch{setShareStatus('Adres çubuğundaki bağlantıyı kopyalayabilirsin.');}setTimeout(()=>setShareStatus(''),3500);};
 const quizThisTendon=(key:string)=>{const side=panel==='lab'?labSettings.side??'right':panel==='tendons'?tendonReturn.current?.side??'right':connectiveSide;openStudyMode('quiz');setQuizTendon(key);tendonReturn.current={key,side};};
 const openDaily=async()=>{if(!atlas)return;let plan=loadDailyPlan();if(!plan){let quizData;try{quizData=await loadChunk(()=>import('./quiz-data'));}catch{/* The quiz panel needs the same file and shows the message. */openStudyMode('quiz');return;}const {reviewQuestions}=quizData;plan=buildDailyPlan(learning.data,id=>reviewQuestions(atlas,[id]).length>0);if(!plan.ids.length)return;saveDailyPlan(plan);}openStudyMode('quiz');setQuizReview(plan.ids);};
 const quizThisMuscle=()=>{const key=muscleFor(chosen?.name??'')?.key;if(!key)return;openStudyMode('quiz');setQuizMuscle(key);};
 const findInModel=(key:string,side:'left'|'right'=sideOf(chosen?.name??'')??'right')=>{openStudyMode('quiz');setQuizFinding(key);tendonReturn.current={key,side};};
 const closeTargetStudy=()=>{const target=tendonReturn.current??((quizTendon||quizFinding)?{key:quizTendon??quizFinding!,side:'right' as const}:undefined);if(target){if(target.key.startsWith('muscle:')){const m=MUSCLES.find(m=>m.key===target.key.slice(7));if(m)selectEducation(m.name,[m.key],target.side);}else if(target.key.startsWith('nerve:')){const n=NERVES.find(n=>n.id===target.key.slice(6));if(n)openNerve(n,target.side);}else openConnective(target.key,target.side);tendonReturn.current=undefined;}else openStudyMode('practice');};
 const casesForSelection=()=>{const m=muscleFor(chosen?.name??'');return m?CASE_JOURNEYS.filter(c=>c.model.keys.includes(m.key)||c.quizKey===m.key):[];};

 const openLab=(key?:string)=>{const muscle=key?.startsWith('muscle:');const start=key??'quadriceps tendon',side=muscle?sideOf(chosen?.name??'')??'right':connectiveSide;const settings:WorkspaceRoute={lesson:'lab',structure:start,compare:muscle?suggestedMuscleComparison(start):suggestedComparison(start),side,labFrame:'centered',labKind:muscle?'muscles':undefined};setLabStructure(key);setLabInitial(settings);setLabSettings(settings);openStudyMode('lab');};
 const openComparisonCard=(key:string)=>{const item=muscleComparisonItem(key);if(item)selectEducation(item.name,item.keys,labSettings.side??'right');else openConnective(key,labSettings.side??'right');};
 const openStudyTab=(tab:StudyTab)=>{openStudyMode(tab==='notebook'?'notebook':'learning');if(tab==='favorites')setLearningView('favorites');};
 const clinicalModel=useMemo(()=>panel==='clinical'&&atlas?clinicalPresentation(atlas,clinical):undefined,[atlas,clinical,panel]);
 const clinicalScene=useMemo<SceneState|undefined>(()=>clinicalModel?{
  ...initial, visible:clinicalModel.visible, selected:clinicalModel.parts.map(part=>part.id),
  contextOpacity:clinicalModel.contextOpacity, hideNames:clinical.mode!=='myotomes',
  view:clinical.view, reset:state.reset+1000000, focus:clinical.focus, clinical:clinicalModel,
 }:undefined,[clinicalModel,clinical.mode,clinical.view,clinical.focus,state.reset]);
 const changeClinical=(change:Partial<ClinicalSelection>)=>{
  if(change.view||change.mode)setState(s=>({...s,reset:s.reset+1}));
  setClinical(current=>{
   const next={...current,...change};
   if(next.mode==='tests')return updateClinicalTests(atlas,current,change);
   if(change.side&&change.side!==current.side&&current.focus>0)next.focus=current.focus+1;
   if(change.mode&&change.mode!==current.mode&&change.focus===undefined){
    next.focus=0;
    if(change.mode==='dermatomes'&&atlas){
     const point=clinicalPresentation(atlas,next).focusPin;
     next.view=point&&point.normal[2]<0?'back':'front';
     if(point&&Math.abs(point.normal[2])<.5)next.focus=current.focus+1;
    }
   }
   if(next.mode==='myotomes'){
    if(!clinicalLevels.some(level=>level.id===next.levelId))next.levelId='C6';
    if(next.mode!==current.mode||next.side!==current.side||next.levelId!==current.levelId){
     next.motorMuscleKey=undefined;
     next.showRelatedMotorMuscles=false;
    }
   }
   return next;
  });
 };
 const pickClinicalPin=(pin:Landmark)=>changeClinical(clinical.mode==='tests'?{region:pin.id,side:pin.side}:{levelId:pin.id,side:pin.side,areaPin:pin});
 const pickClinicalLevel=(levelId:string)=>{
  if(clinical.mode==='myotomes'){
   const view=['C2','C7','S1','S2','S3','S4–5'].includes(levelId)?'back':'front';
   changeClinical({levelId,view,focus:clinical.focus+1});return;
  }
  const point=atlas&&clinicalPresentation(atlas,{...clinical,mode:'dermatomes',levelId,areaPin:undefined}).focusPin;
  const view=point&&point.normal[2]<0?'back':'front';
  changeClinical({mode:'dermatomes',levelId,areaPin:undefined,view,focus:point&&Math.abs(point.normal[2])<.5?clinical.focus+1:0});
 };
 const showDermatomeMap=panel==='clinical'&&clinical.mode==='dermatomes'&&!dermatome3D;
 const sensoryMap=useMemo(()=>parseMapState(studyVariant),[studyVariant]);
 const changeSensoryMap=(next:MapState)=>setStudyVariant(mapVariant(next));
 const pickDermatomeArea=(levelId:string,side:ClinicalSelection['side'],view:MapView)=>
  changeClinical({levelId,side,view,areaPin:undefined,focus:0});
 const changeDermatomeView=(useModel:boolean)=>{
  if(useModel){setError('');setProgress(0);}
  setDermatome3D(useModel);
 };
 const dermatomeMap=(initialFrame:MapView|'both',className:string)=>
  <Suspense fallback={null}><DermatomeMap className={className} phone={initialFrame!=='both'} level={clinical.levelId} side={clinical.side} state={sensoryMap} onState={changeSensoryMap} onPick={pickDermatomeArea}/></Suspense>;
 useEffect(()=>{if(panel!=='cases')setCaseWithModel(false);},[panel]);
 const practiceMenu=panel==='practice'||panel===null&&workspace==='practice';
 const readerOnly=practiceMenu||panel==='cases'&&!caseWithModel||['lab','notebook','learning','tendons','knee-course','courses','posture','breathing','flashcards','regional-course','neuro-exam','osce','measures','reflexes','nerve-cards','spine-topic'].includes(panel??'');
 const saveCurrent=()=>{if(notebookDraft){openStudyMode('notebook');return;}setNotebookDraft({id:newNotebookId(),title:chosen?.name??({shoulder:'Omuz',elbow:'Dirsek',knee:'Diz',hip:'Kalça',ankle:'Ayak bileği',hand:'El ve parmaklar',gait:'Yürüyüş'} as Record<string,string>)[currentRoute.lesson]+' · '+Math.round(currentRoute.progress??0)+'%',note:'',collection:'',hash:routeHash,updatedAt:0,archived:false});openStudyMode('notebook');};
 const [sheetSize,setSheetSize]=useMobileSheet(panel,details&&(selectedParts.length>0||!!nerveSelection||!!chosen?.id.startsWith('edu-')),chosen?.id),mobileExpanded=sheetSize==='big';
 const changeMobileReading=(expanded:boolean)=>{setSheetSize(expanded?'big':'small');setState(s=>({...s,reset:s.reset+1}));};
 return <main id="main-content" tabIndex={-1} className="studio workspace-layout" data-workspace={workspace} data-reading-only={readerOnly} data-dermatome-map={showDermatomeMap || undefined} data-mobile-expanded={mobileExpanded} data-mobile-sheet={sheetSize} data-model-tool={toolsOpen??undefined} data-tools-replace-card={toolLayout.replaceCard?'true':undefined}>
  <WorkspacePanelHandles/>
  <a className="skip-link" href="#main-content" onClick={e=>{e.preventDefault();const target=document.querySelector<HTMLElement>('.knee-course,.study-hub,.anatomy-lab,#atlas-content,.practice-menu,.learning-panel,.study-panel,.shoulder-panel')??document.getElementById('main-content');if(target){target.tabIndex=-1;target.focus();}}}>Çalışma alanına geç</a>
  <header className="identity"><Button variant="ghost" className="workspace-back icon-button" onClick={()=>{if(!closedByPress())goBack();}} disabled={!canGoBack} aria-label="Önceki bölüme dön" title="Önceki bölüme dön"><ArrowLeft size={20}/></Button><h1>Fizyo Atlas</h1></header>
  {!atlas&&readerOnly&&!error&&<div className="loading glass" role="status">Çalışma alanı hazırlanıyor…</div>}
  {atlas&&!readerOnly&&!showDermatomeMap&&<Suspense fallback={null}><AnatomyScene key={viewerAttempt} compatibility={compatibility} atlas={atlas} state={clinicalScene??{...state,areas:atlas&&bone?boneAreaState(atlas,bone.key,state.selected,area):undefined,inspectorOpen:details&&(selectedParts.length>0||!!nerveSelection||!!chosen?.id.startsWith('edu-'))}} onSelect={choosePart} onArea={key=>{if(key)openArea(key,false);}} onClinicalPick={pickClinicalPin} onProgress={n=>{setProgress(n);if(n===100)setError('');}} onError={setError}/></Suspense>}
  <div className="vignette"/>
  {!details&&workspace==='atlas'&&state.isolate&&bone&&<div className="alone-actions"><Button variant="outline" onClick={wholeBody}>Tüm modele dön</Button><Button variant="outline" onClick={()=>setDetails(true)}>Kemik kartı</Button></div>}
  {showDermatomeMap&&dermatomeMap('both','dermatome-map-desktop')}
  {panel==='knee-course'&&atlas&&<Suspense fallback={<section className="knee-course" role="status">Diz dersi hazırlanıyor…</section>}><KneeCourse atlas={atlas} course={course} routeStep={courseStep} onStep={(next,replace)=>{if(replace)completing.current='knee-course';setCourseStep(next);}} onClose={()=>openStudyMode('courses')}/></Suspense>}
  {panel==='courses'&&atlas&&<Suspense fallback={<section className="knee-course" role="status">Modüller hazırlanıyor…</section>}><CourseCatalog onOpen={id=>{if(id==='knee-foundations')openStudyMode('knee-course');else{setRegionalId(id);openStudyMode('regional-course');}}}/></Suspense>}
  {panel==='regional-course'&&atlas&&<Suspense fallback={<section className="knee-course" role="status">Bölge dersi hazırlanıyor…</section>}><RegionalCourse key={regionalId} id={regionalId} atlas={atlas} routeStep={courseStep} routeMotion={courseMotion} routeSide={courseSide} onPosition={(stop,side,replace)=>{setCourseMotion(stop);setCourseSide(side);if(replace)completing.current='regional-course'+regionalId;}} onStep={(next,replace)=>{if(replace)completing.current='regional-course'+regionalId;setCourseStep(next);}} onClose={()=>openStudyMode('courses')}/></Suspense>}
  {panel==='spine'&&state.spine&&<Suspense fallback={<section className="study-panel glass" role="status">Çalışma ekranı yükleniyor…</section>}><SpinePanel atlas={atlas??undefined} onLevel={level=>openSpine(undefined,level)} selected={state.selected.length===1?parts.get(state.selected[0]):undefined} value={state.spine} onRegion={openSpine} onClose={()=>openStudyMode('study')}/></Suspense>}
  {(panel==='movements'||panel===null&&workspace==='movements'&&!details)&&<MovementMenu ready={!!atlas} onOpen={openLesson} onClose={()=>setPanel(null)}/>}
  {panel==='posture'&&<Suspense fallback={<section className="practice-menu practice-page" role="status">Konu hazırlanıyor…</section>}><PostureStudy/></Suspense>}
  {panel==='breathing'&&<Suspense fallback={<section className="practice-menu practice-page" role="status">Konu hazırlanıyor…</section>}><BreathingStudy/></Suspense>}
  {panel==='flashcards'&&atlas&&<Suspense fallback={<section className="practice-menu practice-page" role="status">Kartlar hazırlanıyor…</section>}><FlashcardDeck learning={learning}/></Suspense>}
  {practiceMenu&&<PracticeMenu cardsDue={cardsDue(learning.data)} daily={{label:dailyLabel(daily),done:daily.done,total:daily.total,disabled:!learning.canWork,onOpen:()=>void openDaily()}} ready={!!atlas} onOpen={m=>{openStudyMode(m==='exam'?'quiz':m);if(m==='exam')setQuizExam(true);}}/>}
  {(panel==='hip'||panel==='ankle')&&state.lower&&<Suspense fallback={<section className="study-panel glass" role="status">Çalışma ekranı yükleniyor…</section>}><LowerPanel key={state.lower!.side+state.lower!.id+state.lower!.joint} value={state.lower} onAchilles={openAchillesStudy} onCase={()=>{setAchillesCase({...state.lower!,playing:false});setShoulderCase(null);showStudySelection([]);setPanel('cases');}} onChange={changeLower} onAdvance={delta=>setState(s=>{if(!s.lower?.playing)return s;const progress=Math.min(100,s.lower.progress+delta);return {...s,hand:undefined,gait:undefined,spine:undefined,lower:{...s.lower,progress,playing:progress<100}};})} onMuscle={selectMovementMuscle} onClose={()=>openStudyMode('movements')}/></Suspense>}
  {panel==='knee'&&atlas&&state.knee&&<Suspense fallback={<section className="study-panel glass" role="status">Çalışma ekranı yükleniyor…</section>}><KneePanel key={state.knee!.side+state.knee!.id} value={state.knee} onChange={changeKnee} onAdvance={delta=>setState(s=>{if(!s.knee?.playing)return s;const progress=Math.min(100,s.knee.progress+delta);return {...s,knee:{...s.knee,progress,playing:progress<100}};})} onMuscle={selectMovementMuscle} onClose={()=>openStudyMode('movements')}/></Suspense>}
  {panel==='hand'&&atlas&&state.hand&&<Suspense fallback={<section className="shoulder-panel glass" role="status">El modeli hazırlanıyor…</section>}><HandPanel value={state.hand} onChange={changeHand} onMuscle={selectMovementMuscle} onAdvance={delta=>setState(s=>{if(!s.hand?.playing)return s;const progress=Math.min(100,s.hand.progress+delta);return {...s,hand:{...s.hand,progress,playing:progress<100}};})} onClose={()=>openStudyMode('movements')}/></Suspense>}
  {panel==='elbow'&&atlas&&state.elbow&&<Suspense fallback={<section className="study-panel glass" role="status">Çalışma ekranı yükleniyor…</section>}><ElbowPanel key={state.elbow!.side+state.elbow!.id} onMuscle={selectMovementMuscle} value={state.elbow} onChange={changeElbow} onAdvance={delta=>setState(s=>{if(!s.elbow?.playing)return s;const progress=Math.min(100,s.elbow.progress+delta);return {...s,elbow:{...s.elbow,progress,playing:progress<100}};})} onClose={()=>openStudyMode('movements')}/></Suspense>}
  {panel==='gait'&&atlas&&<Suspense fallback={<section className="study-panel glass" role="status">Çalışma ekranı yükleniyor…</section>}><GaitPanel key={routeTick} initialProgress={gaitInitial} initialState={state.gait} onChange={gait=>setState(s=>({...s,gait,lower:undefined,knee:undefined,elbow:undefined,shoulder:undefined,attachments:undefined,selected:[],visible:['skeletal'],hidden:[],isolate:false,explode:0,rotate:false,contextOpacity:1,view:s.gait?s.view:'side',reset:s.reset+(s.gait?0:1)}))} onMuscle={selectMovementMuscle} onClose={()=>openStudyMode('movements')}/></Suspense>}
  {(panel==='learning'||panel==='notebook')&&<StudyHub tab={panel==='notebook'?'notebook':learningView} onTab={openStudyTab} onClose={()=>openStudyMode('study')}>{panel==='notebook'?<Suspense fallback={<section className="study-panel glass" role="status">Çalışma ekranı yükleniyor…</section>}><NotebookPanel drafts={draftStore.drafts} draftError={draftStore.error} retryDraft={draftStore.retry} book={notebook} draft={notebookDraft} onDraft={setNotebookDraft} onClose={()=>openStudyMode('study')}/></Suspense>:<Suspense fallback={<section className="study-panel glass" role="status">Çalışma ekranı yükleniyor…</section>}><LearningPanel favoritesOnly={learningView==='favorites'} learning={learning} onMuscle={key=>key.startsWith('structure:')?openConnective(key.slice('structure:'.length)):selectEducation(key,[key])} onReview={ids=>{openStudyMode('quiz');setQuizReview(ids);}} onClose={()=>openStudyMode('study')}/></Suspense>}</StudyHub>}
  {panel==='lab'&&atlas&&<Suspense fallback={<section className="study-panel glass" role="status">Çalışma ekranı yükleniyor…</section>}><AnatomyLab key={'lab-'+routeTick} atlas={atlas} initialStructure={labStructure} initialRoute={labInitial} clinical={clinicalLab} onRouteChange={setLabSettings} onClose={goBack} onStructure={openComparisonCard} onQuiz={key=>{const side=labSettings.side??'right';openStudyMode('quiz');setQuizTendon(key);tendonReturn.current={key,side};}}/></Suspense>}
    {!details&&motion&&['shoulder','elbow','knee','hip','ankle','hand'].includes(panel??'')&&<Button className="save-motion-button" variant="outline" onClick={saveCurrent}>Konumu deftere kaydet</Button>}
  {panel==='gait'&&<Button className="save-motion-button" variant="outline" onClick={saveCurrent}>Yürüyüş konumunu kaydet</Button>}
  {panel==='quiz'&&atlas&&<Suspense fallback={<section className="study-panel glass" role="status">Çalışma ekranı yükleniyor…</section>}><QuizPanel exam={quizExam} onNewTest={()=>{setQuizReview(undefined);setQuizMuscle(undefined);setQuizTendon(undefined);setQuizFinding(undefined);tendonReturn.current=undefined;}} viewerUnavailable={!!error&&!!atlas} picked={findingPick} findingKey={quizFinding} findingSide={tendonReturn.current?.side??'right'} structureKey={quizTendon} muscleKey={quizMuscle} key={quizReview?.join(',')??quizFinding??quizTendon??quizMuscle??(quizExam?'exam':'new')} learning={learning} reviewIds={quizReview} title={quizReview&&quizReview.join()===loadDailyPlan()?.ids.join()?'Bugün 10 soru':undefined} atlas={atlas} onSelect={showStudySelection} onClose={closeTargetStudy}/></Suspense>}
  {panel==='cases'&&atlas&&<Suspense fallback={<section className="study-panel glass" role="status">Çalışma ekranı yükleniyor…</section>}><ClinicalPanel key={'cases-'+routeTick} initialMode={linkedMode} onCaseChange={(id,mode)=>{setActiveCase(id);setActiveCaseMode(mode);}} initialCaseId={linkedCase??(connectiveCase?CONNECTIVE_STUDIES[connectiveCase.key].caseId:achillesCase?'achilles':shoulderCase?'rotator-cuff':undefined)} onReturnToStructure={connectiveCase?()=>{const back=connectiveCase;setConnectiveCase(null);openConnective(back.key,back.side);}:undefined} onReturnToStudy={achillesCase?()=>{const back=achillesCase;setAchillesCase(null);changeLower(back);}:undefined} onReturnToShoulder={shoulderCase?()=>{const back=shoulderCase;setShoulderCase(null);changeShoulder(back);}:undefined} onLayoutChange={view=>{setCaseWithModel(view==='model');setState(s=>({...s,reset:s.reset+1}));}} onExercise={showCaseExercise} progress={caseProgress} onPrepareModel={system=>setState(s=>({...s,visible:system==='connective'?['skeletal','connective']:system?[system]:DEFAULT_VISIBLE,selected:[],contextOpacity:1,reset:s.reset+1}))} picked={casePick} atlas={atlas} onSelect={showStudySelection} onClose={()=>openStudyMode('practice')}/></Suspense>}
  <nav className="top-actions" aria-label="Ana bölümler">{([{id:'atlas',Icon:PersonStanding,label:'Atlas'},{id:'movements',Icon:Activity,label:'Hareketler'},{id:'clinical',Icon:Stethoscope,label:'Klinik'},{id:'courses',Icon:BookOpen,label:'Öğren'},{id:'practice',Icon:ClipboardCheck,label:'Kendini sına'}] as const).map(item=><a key={item.id} {...navProps(item.id)} href={item.id==='atlas'?'#atlas':item.id==='movements'?'#hareketler':item.id==='clinical'?'#klinik-testler':item.id==='courses'?'#ogren':'#sinama'} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();navigateWorkspace(item.id);}}><item.Icon className="nav-icon" aria-hidden="true"/>{item.label}{item.id==='practice'&&dailyLeft>0&&<span className="nav-count">{dailyLeft}<span className="sr-only"> günlük soru kaldı</span></span>}</a>)}</nav>
  <div className="workspace-utilities"><Button variant="ghost" className="search-button" onClick={()=>{if(!closedByPress())(panel==='search'?goBack:openSearch)();}} aria-label="Yapı ara" title="Ara · kısayol /"><Search size={17}/><span>Ara</span><kbd>/</kbd></Button><ThemeButton/><Button variant="ghost" className="share-button" onClick={()=>void shareLink()} aria-label="Bu çalışmanın bağlantısını kopyala"><Share2 size={17}/><span>Paylaş</span></Button>{shareStatus&&<span className="share-status" role="status">{shareStatus}</span>}<Button variant="ghost" className="icon-button" aria-label="Kaynaklar ve hakkında" onClick={()=>setAbout(true)}><Info size={18}/></Button></div>
  {panel==='shoulder'&&state.shoulder&&<Suspense fallback={<section className="study-panel glass" role="status">Çalışma ekranı yükleniyor…</section>}><ShoulderPanel key={state.shoulder!.side+state.shoulder!.id} atlas={atlas} value={state.shoulder} onStudy={openShoulderStudy} onCase={()=>{setShoulderCase({...state.shoulder!,playing:false});showStudySelection([]);setPanel('cases');}} onChange={changeShoulder} onAdvance={delta=>setState(s=>s.shoulder?.playing?{...s,shoulder:advancePlayback(s.shoulder,delta)}:s)} onClose={closeShoulder} onMuscle={(id,key)=>{if(id)choosePart(id);else selectMovementMuscle(key);}}/></Suspense>}
  <Suspense fallback={<section className="study-panel glass" role="status">Klinik içerik hazırlanıyor…</section>}>
  {panel==='neuro-exam'&&atlas&&<MotorPractice key={studyVariant} atlas={atlas} learning={learning} variant={studyVariant}/>}
  {panel==='osce'&&atlas&&<Osce atlas={atlas} variant={studyVariant} learning={learning}/>}
  {panel==='measures'&&<MeasureStudy variant={studyVariant}/>}
  {panel==='spine-topic'&&atlas&&<SpineTopic atlas={atlas} variant={studyVariant}/>}
  {panel==='nerve-cards'&&atlas&&<NerveCards atlas={atlas} variant={studyVariant}/>}
  {panel==='reflexes'&&<ReflexStudy key={studyVariant} atlas={atlas??undefined} variant={studyVariant}/>}
  {panel==='clinical'&&clinicalModel&&<ClinicalReference value={clinical} parts={clinicalModel.parts} muscles={clinicalModel.muscles} hasPin={!!clinicalModel.focusPin} dermatome3D={dermatome3D} onDermatomeView={changeDermatomeView} dermatomeMap={showDermatomeMap?dermatomeMap('front','dermatome-map-mobile'):undefined} map={sensoryMap} onMap={changeSensoryMap} onChange={changeClinical} onPickLevel={pickClinicalLevel}/>}
  </Suspense>
  {(panel==='study'||panel===null&&workspace==='atlas')&&<AtlasIndex onLab={()=>openLab(atlasTab==='muscles'?'muscle:quadriceps':undefined)} atlas={atlas??undefined} region={atlasRegion} onRegionChange={region=>{setAtlasRegion(region);setDetails(false);}} selectedKey={connective?.key??bone?.key??nerveSelection?.nerve.id??muscleFor(chosen?.name??'')?.key??muscleGroupFor(chosen?.name??'')?.key} activeTab={atlasTab} onTabChange={tab=>{setAtlasTab(tab);setDetails(false);}} onStructure={key=>openConnective(key)} onBone={key=>openBone(key)} ready={!!atlas} onMuscle={selectEducation} onNerve={n=>openNerve(n,undefined)} onSpine={()=>openSpine()}/>}
  {toolsOpen==='layers'&&  <section id="model-layers" style={toolLayout.style} className="layers-panel glass model-popover" aria-label="Katmanlar">
   <ModelToolHeader title="Katmanlar" closeLabel="Katmanları kapat" onClose={closeModelTool} returnToCard={details}/>
   <div className="layer-presets"><Button variant="ghost" aria-pressed={activeSistemler.every(x=>state.visible.includes(x.id))} onClick={()=>showLayers(activeSistemler.map(x=>x.id))}>Tümü</Button><Button variant="ghost" aria-pressed={state.visible.length===1&&state.visible[0]==='skeletal'} onClick={()=>showLayers(['skeletal'])}>İskelet</Button><Button variant="ghost" aria-pressed={state.visible.length===6&&['cardiac','respiratory','digestive','urinary','endocrine','reproductive'].every(id=>state.visible.includes(id as SystemId))} onClick={()=>showLayers(['cardiac','respiratory','digestive','urinary','endocrine','reproductive'])}>Organlar</Button></div>
   <div className="system-list">{activeSistemler.map(s=><div className={`system-row ${state.visible.includes(s.id)?'enabled':''}`} key={s.id}><Button variant="ghost" className="system-name" title={`Yalnız ${s.name.toLocaleLowerCase('tr')} göster`} onClick={()=>{showLayers([s.id]);setState(v=>({...v,highlightedSystem:s.id==='nervous'?'nervous':undefined,hidden:[]}));}}><span className="system-dot" style={{background:s.color}}/>{s.name}<span className="system-count">{counts[s.id]}</span></Button><Switch checked={state.visible.includes(s.id)} onCheckedChange={()=>toggle(s.id)} aria-label={`${s.name} katmanını göster`} /></div>)}</div>
   {selectedParts.length>0&&!state.hideNames&&<ContextOpacityControl value={state.contextOpacity??1} disabled={state.isolate} motion={!!activeMovement} onChange={contextOpacity=>setState(s=>({...s,contextOpacity,highlightedSystem:undefined}))}/>}
   {state.visible.includes('nervous')&&<div className="nerve-layer-note"><label className="plane-toggle">Sinirleri öne çıkar<Switch checked={state.highlightedSystem==='nervous'} onCheckedChange={checked=>setState(s=>({...s,hand:undefined,gait:undefined,spine:undefined,highlightedSystem:checked?'nervous':undefined}))}/></label><p>Diğer katmanlar saydamlaştırılır. Modelde bulunan sinir yapıları gösterilir.</p><Button variant="outline" onClick={()=>setState(s=>({...s,visible:['nervous'],hidden:[],highlightedSystem:'nervous',selected:[],isolate:false,reset:s.reset+1}))}>Yalnız sinir sistemi</Button></div>}<div className="panel-foot"><span>{visibleCount.toLocaleString()} parça görünür</span><Button variant="ghost" onClick={()=>showLayers([])}>Tümünü gizle</Button></div>
  </section>}
  {panel==='search'&&<section className="search-panel glass" aria-label="Anatomi ara"><div className="panel-heading"><span>Fizyo Atlas’ta ara</span><Button variant="ghost" className="icon-button" onClick={goBack} aria-label="Aramayı kapat"><X size={18}/></Button></div><Combobox<WorkspaceSearchResult> items={results} value={null} onValueChange={value=>{if(value?.route){navigation.current?.open(workspaceHash(value.route));}else if(value)choose(value);}} inputValue={query} onInputValueChange={setQuery} itemToStringLabel={c=>c.name} filter={null} open onOpenChange={(open,event)=>{if(!open&&event.reason!=='item-press')goBack();}}><ComboboxInput autoFocus placeholder="Aşil, Lachman, L5…" aria-label="Anatomik yapı ara" showTrigger={false}/><ComboboxContent className="anatomy-search-results">{corrected&&<p className="search-correction" role="status">Bunu mu demek istedin? <strong>{corrected}</strong> için sonuçlar:</p>}<ComboboxEmpty>{query.trim()?'Eşleşen içerik bulunamadı.':'Bir yapı, test, sinir kökü veya vaka yaz.'}</ComboboxEmpty>{query.trim()&&!results.length&&<div className="search-help"><p>Şunları deneyebilirsin:</p><div>{['aşil tendonu','ön çapraz bağ','Lachman','L5'].map(example=><Button key={example} variant="outline" onClick={()=>setQuery(example)}>{example}</Button>)}</div><p>Ya da listeden seç: <a href="#atlas?tur=muscles">Kaslar</a> · <a href="#atlas?tur=nerves">Sinirler</a> · <a href="#atlas?tur=connective">Bağ ve tendonlar</a> · <a href="#atlas?tur=bones">Kemikler</a> · <a href="#ogren">Bölge dersleri</a></p></div>}<ComboboxList>{(c:WorkspaceSearchResult)=><ComboboxItem key={c.id} value={c}><span className="search-result-name">{searchRowName(c)}</span><span className="small-number">{resultDetails.get(c)}</span></ComboboxItem>}</ComboboxList></ComboboxContent></Combobox><p className="search-note">{!query?'Yapı, klinik test, dermatom, miyotom ve vaka ara.':null}</p></section>}
  {!readerOnly&&panel!=='clinical'&&<nav className="model-toolbar glass" aria-label="Model araçları" data-collapsed={showModelTools?undefined:true} data-foldable={workspace==='atlas'?undefined:true}>{showModelTools&&([{id:'view',label:'Görünüm',Icon:RotateCcw},{id:'layers',label:'Katmanlar',Icon:Layers3},{id:'separate',label:'Yapıları ayır',Icon:MoveHorizontal},{id:'selection',label:'Seçili yapı',Icon:Crosshair}] as const).map(tool=><Button key={tool.id} variant={toolsOpen===tool.id?'default':'ghost'} disabled={tool.id==='selection'&&(!selectedParts.length||state.hideNames)} aria-expanded={toolsOpen===tool.id} aria-controls={'model-'+tool.id} onClick={()=>setToolsOpen(open=>open===tool.id?null:tool.id)}><tool.Icon aria-hidden="true"/>{tool.label}</Button>)}{workspace!=='atlas'&&<Button className="model-toolbar-toggle" variant="ghost" aria-expanded={showModelTools} aria-label={showModelTools?'Model araçlarını kapat':undefined} title={showModelTools?'Model araçlarını kapat':undefined} onClick={()=>{setToolsOpen(null);setToolbarOpen(!showModelTools);}}>{showModelTools?<X size={18}/>:<><SlidersHorizontal aria-hidden="true"/>Model araçları</>}</Button>}{panel!=='search'&&<MobileReadingButton expanded={mobileExpanded} onChange={changeMobileReading}/>}</nav>}
  {!readerOnly&&panel!=='search'&&!showDermatomeMap&&!toolLayout.replaceCard&&<MobileSheetGrip size={sheetSize} onChange={setSheetSize}/>}
  {toolsOpen==='view'&&<section id="model-view" style={toolLayout.style} className="model-popover glass" aria-label="Görünüm araçları"><ModelToolHeader title="Görünüm" closeLabel="Görünümü kapat" onClose={closeModelTool} returnToCard={details}/>  <nav className="view-controls" aria-label="Kamera yönü">{(['three-quarter','front','side','back'] as View[]).map((v,i)=><Button variant="ghost" key={v} className={state.view===v?'active':''} aria-pressed={state.view===v} disabled={state.explode>.8&&v!=='front'} onClick={()=>setState(s=>({...s,view:v,reset:s.reset+1,rotate:false}))} title={['Çapraz','Ön','Yan','Arka'][i]} aria-label={['Çapraz','Ön','Yan','Arka'][i]}><span>{['Çapraz','Ön','Yan','Arka'][i]}</span></Button>)}<i/><Button variant="ghost" disabled={state.explode>=.4} aria-label={state.rotate?'Dönüşü durdur':'Otomatik döndür'} title="Otomatik döndür" className={state.rotate?'active':''} onClick={()=>setState(s=>({...s,rotate:!s.rotate}))}>{state.rotate?<Pause size={17}/>:<RotateCw size={18}/>}</Button><Button variant="ghost" aria-label="Görünümü sıfırla" title="Sıfırla" onClick={reset}><RotateCcw size={17}/></Button></nav><Button variant="outline" onClick={wholeBody}>Tüm vücuda dön</Button><p className="tool-hint">Tek parmak: döndür · İki parmak: yakınlaştır ve kaydır<br/>Fare: sürükle ve tekerlek · Klavye: oklar, +/−, Home</p></section>}
  {toolsOpen==='separate'&&<section id="model-separate" style={toolLayout.style} className="model-popover glass" aria-label="Yapıları ayır"><ModelToolHeader title="Yapıları ayır" closeLabel="Ayırma aracını kapat" onClose={closeModelTool} returnToCard={details}/><p className="tool-hint">Serbest atlas görünümünde yapıları aralayarak incele. Bu işlem hareket oynatıcısını kapatır.</p><div className="explode-control"><div className="explode-label"><label id="explode-label">Yapıları birbirinden ayır</label><output>{Math.round(state.explode*100)}<span>%</span></output></div><Slider aria-labelledby="explode-label" min={0} max={100} step={1} value={[state.explode*100]} onValueChange={v=>{setState(s=>separateStructures(s,Array.isArray(v)?v[0]:v));setDetails(false);setWorkspace('atlas');setPanel('study');}}/><div className="slider-endpoints"><span>Birleşik</span><span>Ayrılmış</span></div></div><Button variant="outline" onClick={()=>setState(s=>({...s,explode:0}))}>Birleştir</Button></section>}
  {toolsOpen==='selection'&&<section id="model-selection" style={toolLayout.style} className="model-popover glass" aria-label="Seçili yapı araçları"><ModelToolHeader title="Seçili yapı" closeLabel="Seçili yapı araçlarını kapat" onClose={closeModelTool} returnToCard={details}/><ContextOpacityControl value={state.contextOpacity??1} disabled={state.isolate} motion={!!activeMovement} onChange={contextOpacity=>setState(s=>({...s,contextOpacity,highlightedSystem:undefined}))}/><Button variant="outline" onClick={()=>setState(s=>({...s,focus:(s.focus??0)+1,rotate:false}))}>Seçilene odaklan</Button><Button variant="ghost" onClick={()=>{setState(s=>({...s,selected:[],isolate:false,attachments:undefined}));setNerveSelection(null);dismissDetails();}}>Seçimi kaldır</Button>{!activeMovement&&<Button variant="outline" onClick={()=>setState(s=>({...s,isolate:!s.isolate,explode:0}))}>{state.isolate?'Çevreyi göster':'Yalnız seçili yapı'}</Button>}{!activeMovement&&<Button variant="outline" onClick={()=>{setState(s=>({...s,hidden:[...new Set([...(s.hidden??[]),...s.selected])],selected:[],isolate:false}));setDetails(false);setToolsOpen(null);}}>Seçileni gizle</Button>}</section>}
  {!readerOnly&&panel!=='clinical'&&(state.hidden?.length??0)>0&&<Button className="restore-hidden" variant="outline" onClick={()=>setState(s=>({...s,hidden:[]}))}>Gizlenen yapıları geri getir</Button>}
  {progress<100&&!readerOnly&&!showDermatomeMap&&!error&&!state.hideNames&&<div className="loading glass" role="status"><Activity size={18}/><div><strong>Anatomi hazırlanıyor</strong><span>{progress}% · Yükleniyor {atlas?atlas.parts.length.toLocaleString('tr-TR')+' parça':'yapı listesi'}</span><div className="loading-track"><i style={{width:`${progress}%`}}/></div></div></div>}
  {error&&!showDermatomeMap&&(!readerOnly||!atlas)&&((panel!=='tendons'&&!state.hideNames)||!atlas)&&<div className="loading glass error" role="alert"><p>{error}</p><Button variant="ghost" onClick={()=>{setError('');setProgress(0);if(atlas){setCompatibility(true);setViewerAttempt(v=>v+1);}else setCatalogAttempt(v=>v+1);}}>{atlas?'Uyumlu modla yeniden dene':'Kataloğu yeniden yükle'}</Button></div>}
  <Sheet open={details&&(selectedParts.length>0||!!nerveSelection||!!chosen?.id.startsWith('edu-'))} modal={false} disablePointerDismissal onOpenChange={open=>{if(!open)dismissDetails();else setDetails(true);}}><SheetContent initialFocus={detailTitle} inert={toolLayout.replaceCard} aria-hidden={toolLayout.replaceCard?true:undefined} className={`detail-sheet glass ${state.isolate?'is-isolated':''}`} showCloseButton={true}><div className="detail-header">{activeMovement&&<Button variant="outline" onClick={goBack}>← {({shoulder:'Omuz',elbow:'Dirsek',knee:'Diz',hip:'Kalça',ankle:'Ayak bileği',hand:'El ve parmaklar',gait:'Yürüyüş'} as Record<string,string>)[activeMovement]} hareketine dön</Button>}{returnLower.current&&<Button variant="outline" onClick={()=>{const back=returnLower.current!;returnLower.current=undefined;changeLower(back);}}>← {returnLower.current.joint==='hip'?'Kalça':'Ayak bileği'} hareketine dön</Button>}{returnKnee.current&&<Button variant="outline" onClick={()=>{const back=returnKnee.current!;returnLower.current=undefined;returnKnee.current=undefined;changeKnee(back);}}>← Diz hareketine dön</Button>}{returnElbow.current&&<Button variant="outline" onClick={()=>{const back=returnElbow.current!;returnElbow.current=undefined;changeElbow(back);}}>← Dirsek hareketine dön</Button>}{returnShoulder.current&&<Button variant="outline" onClick={()=>{const back=returnShoulder.current!;returnShoulder.current=undefined;changeShoulder(back);}}>← Omuz hareketine dön</Button>}{activeMovement&&<p className="context-note" role="status">Hareket, kası incelemen için %{Math.round(motion?.progress??state.gait?.progress??0)} konumunda duraklatıldı.</p>}<div className="detail-accent" style={{background:system?.color}}/><div className="eyebrow">{nerveSelection?'SİNİR KARTI':connective?`${connective.kind.toLocaleUpperCase('tr')} KARTI`:bone?`${bone.kind.toLocaleUpperCase('tr')} KARTI`:system?.name??'ANATOMİ'}</div><SheetTitle ref={detailTitle} tabIndex={-1} className="structure-title">{nerveSelection?.nerve.name??anatomyLabel(chosen?.name??'')}</SheetTitle></div><div className="card-visibility">{selectedParts.length>0&&!state.hideNames&&!(state.isolate&&bone&&boneAreas(bone.key))&&<ContextOpacityControl value={state.contextOpacity??1} disabled={state.isolate} motion={!!activeMovement} onReveal={()=>setState(s=>({...s,isolate:false,contextOpacity:.2}))} onChange={contextOpacity=>setState(s=>({...s,contextOpacity,highlightedSystem:undefined}))}/>}</div><div className="detail-scroll" key={`${chosen?.id}-${state.isolate}`}><SheetDescription className="structure-description">{nerveSelection?'Sinir ve motor hedefleri':connective?'Yapının anatomik bağlantıları':bone?'Kemik anatomisi ve klinik not':selected?.system==='muscular'?'Kas anatomisi ve klinik bağlantılar':'Anatomik yapı'}</SheetDescription>{nerveSelection&&atlas?<NerveCard nerve={nerveSelection.nerve} atlas={atlas} side={nerveSelection.side} focus={nerveSelection.focus} onFind={()=>findInModel('nerve:'+nerveSelection.nerve.id,nerveSelection.side??'right')} onSide={side=>openNerve(nerveSelection.nerve,side,nerveSelection.focus)} onLesson={openMuscleLesson} onMuscle={selectNerveMuscle} onTargets={showNerveTargets} onNerve={()=>openNerve(nerveSelection.nerve,nerveSelection.side)}/>:<>{connective&&learning.error&&<div role="alert"><p>{learning.error}</p><Button disabled={learning.pending} onClick={()=>void learning.retry()}>Yeniden dene</Button></div>}{!muscleGroupFor(chosen?.name??'')&&!muscleFor(chosen?.name??'')&&<SelectionLegend members={selectionMembers}/>}<EducationCard muscleTools={atlas&&muscleFor(chosen?.name??'')?{active:cardTool,onTool:changeMuscleTool,attachments:ATTACHMENTS[attachmentKey]?<AttachmentControls compact atlas={atlas} muscleKey={attachmentKey} value={state.attachments} side={sideOf(chosen?.name??'')??'right'} onChange={showAttachments}/>:undefined,nerve:nervesForMuscle(chosen?.name??'').length?<MuscleNerveControls atlas={atlas} nerves={nervesForMuscle(chosen?.name??'')} value={muscleNervePreview} onChange={previewMuscleNerve} onCard={openNerve}/>:undefined,motion:<>{activeMovement&&<MotionInterpretation state={routeScene} muscle={muscleFor(chosen?.name??'')!.key} name={chosen?.name}/>} {muscleFor(chosen?.name??'')&&<MuscleRootLinks muscleKey={muscleFor(chosen?.name??'')!.key} side={sideOf(chosen?.name??'')}/>}<MuscleMovementLinks key={chosen?.id} name={chosen?.name??''} onOpen={link=>{clearMuscleTool();openMuscleLesson(link);}}/></>,modelSources:<section className="card-model-sources"><h3>Kaynak model ve kapsam</h3>{atlas&&chosen&&<CoverageBadges coverage={structureCoverage(atlas,chosen.name,chosen.elements,nerveSelection?.nerve,nerveSelection?.side)}/>}{selectedParts.length>1&&<div className="member-list"><h3>İçerdiği yapılar</h3>{selectedParts.slice(0,50).map(p=><Button variant="ghost" key={p.id} onClick={()=>choosePart(p.id)}><span>{p.system==='skeletal'?anatomyLabel(p.name):p.name}</span><ChevronRight size={14}/></Button>)}{selectedParts.length>50&&<p>Ve {selectedParts.length-50} ek anatomik parça.</p>}</div>}<a className="source-link" href={selected?.id.startsWith('O3D-')?'https://anatomytool.org/open3dmodel-create':selected?.id.startsWith('ZA-')?'https://github.com/Z-Anatomy/Models-of-human-anatomy':'https://lifesciencedb.jp/bp3d/'} target="_blank" rel="noreferrer">Model kaynağını aç <ArrowUpRight size={14}/></a></section>}:undefined} groupControls={muscleGroupFor(chosen?.name??'')&&<><label className="muscle-group-side">Gösterilen taraf<select aria-label="Kas grubunun tarafı" value={sideOf(chosen?.name??'')??'both'} onChange={e=>{const group=muscleGroupFor(chosen?.name??'')!;const side=e.target.value;choose({id:'edu-'+group.key,name:(side==='both'?'':side==='left'?'Left ':'Right ')+group.name,elements:elementsFor(atlas!,group.keys).filter(id=>side==='both'||sideOf(parts.get(id)?.name??'')===side)},!!activeMovement);setState(s=>({...s,isolate:state.isolate}));}}><option value="both">İki taraf</option><option value="right">Sağ</option><option value="left">Sol</option></select></label><Button variant="outline" onClick={()=>openLab('muscle:'+muscleGroupFor(chosen?.name??'')!.key)}>Kasları karşılaştır</Button>{!activeMovement&&<Button variant="outline" aria-pressed={state.isolate} onClick={()=>setState(s=>({...s,isolate:!s.isolate,explode:0,rotate:false,focus:(s.focus??0)+1}))}>{state.isolate?'Ana modelde göster':'Yalnız grubu göster'}</Button>}</>} onMuscle={(name,keys)=>{const side=sideOf(chosen?.name??'');choose({id:'edu-'+keys[0],name:(side?(side==='left'?'Left ':'Right '):'')+name,elements:elementsFor(atlas!,keys).filter(id=>!side||sideOf(parts.get(id)?.name??'')===side)},!!activeMovement);}} actions={connective?<ConnectiveControls trace={!!state.trace} onTrace={value=>{setState(s=>({...s,trace:value}));if(value&&ATTACHMENTS[connective!.key])showAttachments({key:connective!.key,side:connectiveSide,mode:'insertion'});}} onLab={()=>openLab(connective!.key)} onFind={findingIds(connective.key).length?()=>{tendonReturn.current={key:connective.key,side:connectiveSide};openStudyMode('quiz');setQuizFinding(connective.key);}:undefined} onQuiz={tendonQuestionIds(connective.key).length?()=>quizThisTendon(connective.key):undefined} pending={learning.pending||!learning.canWork} favorite={learning.data.favorites.includes('structure:'+connective.key)} onFavorite={()=>void learning.favorite('structure:'+connective.key,!learning.data.favorites.includes('structure:'+connective.key))} structureKey={connective.key} side={connectiveSide} opacity={state.contextOpacity??1} local={!!state.hidden?.length} onSelect={(side,local)=>openConnective(connective.key,side,local)} onOpacity={contextOpacity=>setState(s=>({...s,contextOpacity}))} onBack={()=>{openStudyMode('study');setAtlasTab('connective');}} onMotion={openConnectiveMotion} onCase={()=>{const id=CONNECTIVE_STUDIES[connective.key].caseId;setLinkedCase(id);setActiveCase(id);setLinkedMode('learn');setActiveCaseMode('learn');setConnectiveCase({key:connective.key,side:connectiveSide});setAchillesCase(null);setShoulderCase(null);showStudySelection([]);setPanel('cases');}}/>:muscleFor(chosen?.name??'')&&<MuscleStudyActions compact onSave={saveCurrent} onQuiz={quizThisMuscle} onFind={()=>findInModel('muscle:'+muscleFor(chosen?.name??'')!.key)} onCompare={()=>openLab('muscle:'+muscleFor(chosen?.name??'')!.key)}  onCase={casesForSelection()[0]?()=>{const id=casesForSelection()[0].id;openStudyMode('cases');setLinkedCase(id);setActiveCase(id);}:undefined} favorite={learning.data.favorites.includes(muscleFor(chosen?.name??'')!.key)} pending={!learning.canWork||learning.pending} error={learning.error} onRetry={()=>void learning.retry()} onFavorite={()=>{const key=muscleFor(chosen?.name??'')!.key;void learning.favorite(key,!learning.data.favorites.includes(key));}}/>} name={chosen?.name??''} bones={bones} boneAreas={atlas&&bone&&boneAreas(bone.key)?{active:area,sample:boneSample,alone:state.isolate&&!!boneAreaState(atlas,bone.key,state.selected),onArea:openArea,onAlone:alone=>{if(alone)openArea(area);else wholeBody();}}:undefined} boneControls={atlas&&bone?<>{bonePaired(atlas,bone.key)&&<label className="nerve-side"><span>Gösterilen taraf</span><select aria-label="Kemik kartının tarafı" value={sideOf(chosen?.name??'')??'both'} onChange={e=>openBone(bone.key,e.target.value as BoneSide)}><option value="right">Sağ</option><option value="left">Sol</option><option value="both">İki taraf</option></select></label>}{(bone.parts.length>1&&(!chosen?.id.startsWith('bone-')||!!boneSample&&state.selected.length===1)||state.isolate&&!boneAreas(bone.key))&&<div className="nerve-group-actions">{bone.parts.length>1&&(!chosen?.id.startsWith('bone-')||!!boneSample&&state.selected.length===1)&&<Button variant="outline" onClick={()=>openBone(bone.key,sideOf(chosen?.name??'')??'both',undefined,true)}><span className="wide-text">Grubun tamamını göster</span><span className="phone-text">Tüm grup</span></Button>}{state.isolate&&!boneAreas(bone.key)&&<Button variant="outline" onClick={wholeBody}>Tüm modelde göster</Button>}</div>}</>:bones.length>1?<div className="nerve-targets">{bones.map(b=><Button key={b.key} variant="ghost" onClick={()=>openBone(b.key)}>{b.name}<span>Kemik kartı ↗</span></Button>)}</div>:undefined} system={connective?'connective':muscleFor(chosen?.name??'')?'muscular':selected?.system??(chosen?.id.startsWith('edu-')?'muscular':'')}/>{!muscleFor(chosen?.name??'')&&muscleLessons(chosen?.name??'').length>1&&<Disclosure title="Diğer ilişkili hareketler"><section className="muscle-lesson-links"><div className="case-list">{muscleLessons(chosen?.name??'').slice(1).map(link=><Button key={link.lesson+link.id} variant="outline" onClick={()=>openMuscleLesson(link)}>{link.label} → {link.lesson==='regional-course'?'Ders':'Oynatıcı'}</Button>)}</div></section></Disclosure>}{!muscleFor(chosen?.name??'')&&ATTACHMENTS[attachmentKey]&&<Disclosure title={connective?'Kemik bağlantısını modelde göster':'Origo ve insertioyu modelde göster'}>{atlas&&<AttachmentControls atlas={atlas} muscleKey={attachmentKey} value={state.attachments} side={connective?connectiveSide:sideOf(chosen?.name??'')??'right'} onChange={showAttachments}/>}</Disclosure>}</>}{chosen?.name.includes('part of')&&<p className="context-note">Modelde kasın bir bölümü seçili; kart tüm kası açıklar.</p>}{chosen?.id.startsWith('edu-')&&!selectedParts.length&&<p className="context-note">Bu kasın 3D geometrisi kaynak modelde bulunmuyor. Eğitim kartını inceleyebilirsin.</p>}{!muscleFor(chosen?.name??'')&&<Disclosure title="Kaynak model ve kapsam">{atlas&&chosen&&<CoverageBadges coverage={structureCoverage(atlas,chosen.name,chosen.elements,nerveSelection?.nerve,nerveSelection?.side)}/>}{selectedParts.length>1&&<div className="member-list"><h3>İçerdiği yapılar</h3>{selectedParts.slice(0,50).map(p=><Button variant="ghost" key={p.id} onClick={()=>choosePart(p.id)}><span>{p.system==='skeletal'?anatomyLabel(p.name):p.name}</span><ChevronRight size={14}/></Button>)}{selectedParts.length>50&&<p>Ve {selectedParts.length-50} ek anatomik parça.</p>}</div>}<a className="source-link" href={selected?.id.startsWith('O3D-')?'https://anatomytool.org/open3dmodel-create':selected?.id.startsWith('ZA-')?'https://github.com/Z-Anatomy/Models-of-human-anatomy':'https://lifesciencedb.jp/bp3d/'} target="_blank" rel="noreferrer">Model kaynağını aç <ArrowUpRight size={14}/></a></Disclosure>}</div><div className="detail-footer"><div className="detail-actions">{!muscleFor(chosen?.name??'')&&<Button variant="outline" onClick={saveCurrent}>Deftere kaydet</Button>}<Button disabled={!selectedParts.length} className="primary-action" onClick={()=>{const camera=muscleCamera(selectedParts);setState(s=>({...s,...(camera&&{view:camera.view,focusSide:camera.focusSide}),focus:(s.focus??0)+1,rotate:false}));}}><Focus size={18}/> Modelde göster</Button></div></div></SheetContent></Sheet>
  <Sheet open={about} onOpenChange={setAbout}><SheetContent className="about-sheet glass"><div className="eyebrow">KAYNAKLAR VE KAPSAM</div><SheetTitle className="structure-title">Fizyo Atlas hakkında</SheetTitle><SheetDescription>BodyParts3D erkek referans modeli ve fizyoterapi eğitim kartları.</SheetDescription><AboutContent onTour={()=>{setAbout(false);setTour(true);}}/></SheetContent></Sheet><FirstVisitTour open={tour} onOpenChange={setTour}/>
 </main>;
}
import './workspace.css';
import './clinical-reference.css';
import './mobile-workspace.css';

import './atlas-expansion.css';

import './study-workspace.css';
import './clinical-study.css';
import './finding-projection.css';

import './panel-widths.css';
import './chunk-recovery.css';

import './knee-course.css';
import './mobile-nav.css';
import './vitrin.css';
import './flashcards.css';
import './comparison.css';
