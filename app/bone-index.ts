import type {Atlas,Part,View} from './anatomy';
import type {STUDY_REGIONS} from './study-map';
type Region=Exclude<keyof typeof STUDY_REGIONS,'all'>;
/** The list of bone cards. The texts live in bone-data.ts, which is loaded when a card opens. */
export interface Bone {key:string;name:string;tr:string;kind:'Kemik'|'Kemik grubu'|'Kıkırdak'|'Diş ve diş eti';group:string;regions:Region[];parts:string[];view:View;aliases:string[];}
const ORDINALS=['first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth'];
const range=(from:number,to:number,suffix:string)=>ORDINALS.slice(from-1,to).map(n=>`${n} ${suffix}`);
const FINGERS=['index finger','middle finger','ring finger','little finger'],TOES=['second toe','third toe','fourth toe','little toe'];
const bone=(group:string,regions:Region[],key:string,name:string,tr:string,parts:string[]=[key],more:Partial<Pick<Bone,'kind'|'view'|'aliases'>>={}):Bone=>({key,name,tr,kind:'Kemik',view:'three-quarter',aliases:[],group,regions,parts,...more});
const HEAD='Baş ve yüz',NECK='Boyun ve gırtlak',SPINE='Omurga',CHEST='Göğüs kafesi',ARM='Omuz kuşağı ve kol',FOREARM='Önkol',WRIST='El bileği',HAND='El',PELVIS='Pelvis',LEG='Uyluk ve bacak',FOOT='Ayak bileği ve ayak';
export const BONE_GROUPS=[ARM,CHEST,FOREARM,WRIST,HAND,SPINE,PELVIS,LEG,FOOT,HEAD,NECK];
const teeth=['upper','lower'].flatMap(jaw=>['central secondary incisor','lateral secondary incisor','secondary canine','first secondary premolar','second secondary premolar','first secondary molar','second secondary molar'].map(n=>`${jaw} ${n} tooth`));
export const BONES:Bone[]=[
 bone(ARM,['shoulder'],'clavicle','Clavicula','köprücük kemiği',undefined,{view:'front',aliases:['klavikula']}),
 bone(ARM,['shoulder'],'scapula','Scapula','kürek kemiği',undefined,{view:'back',aliases:['skapula','akromion','acromion','korakoid','glenoid']}),
 bone(ARM,['shoulder','elbow'],'humerus','Humerus','kol kemiği',undefined,{view:'front',aliases:['üst kol kemiği','epikondil','tuberculum majus']}),
 bone(CHEST,['shoulder'],'sternum','Sternum','göğüs kemiği',['manubrium','body of sternum','xiphoid process'],{view:'front',aliases:['iman tahtası','manubrium','ksifoid','xiphoid','louis açısı']}),
 bone(CHEST,['shoulder'],'first rib','Costa I','1. kaburga',undefined,{view:'front',aliases:['birinci kaburga','kosta']}),
 bone(CHEST,['shoulder'],'true ribs','Costae II–VII','2–7. kaburgalar',range(2,7,'rib'),{kind:'Kemik grubu',view:'front',aliases:['kaburga','kosta','gerçek kaburgalar','costae verae']}),
 bone(CHEST,['shoulder'],'false ribs','Costae VIII–X','8–10. kaburgalar',range(8,10,'rib'),{kind:'Kemik grubu',aliases:['kaburga','kosta','yalancı kaburgalar','costae spuriae']}),
 bone(CHEST,['shoulder','spine'],'floating ribs','Costae XI–XII','11. ve 12. kaburgalar',range(11,12,'rib'),{kind:'Kemik grubu',view:'back',aliases:['kaburga','kosta','yüzen kaburgalar','costae fluctuantes']}),
 bone(CHEST,['shoulder'],'costal cartilages','Cartilagines costales','kaburga kıkırdakları',range(1,7,'costal cartilage'),{kind:'Kıkırdak',view:'front',aliases:['kostal kıkırdak','kostokondral']}),
 bone(FOREARM,['elbow'],'radius','Radius','döner kemik',undefined,{view:'front',aliases:['önkol kemiği','radius başı']}),
 bone(FOREARM,['elbow'],'ulna','Ulna','dirsek kemiği',undefined,{aliases:['olekranon','olecranon']}),
 bone(WRIST,['elbow'],'scaphoid','Os scaphoideum','sandalsı kemik',undefined,{view:'front',aliases:['skafoid','karpal','el bileği kemikleri']}),
 bone(WRIST,['elbow'],'lunate','Os lunatum','ayımsı kemik',undefined,{view:'front',aliases:['lunat','karpal','el bileği kemikleri']}),
 bone(WRIST,['elbow'],'triquetral','Os triquetrum','üç köşeli kemik',undefined,{view:'back',aliases:['triquetrum','trikuetrum','karpal','el bileği kemikleri']}),
 bone(WRIST,['elbow'],'pisiform','Os pisiforme','bezelyemsi kemik',undefined,{view:'front',aliases:['pisiform','karpal','el bileği kemikleri']}),
 bone(WRIST,['elbow'],'trapezium','Os trapezium','trapezyum',undefined,{view:'front',aliases:['multangulum majus','karpal','el bileği kemikleri']}),
 bone(WRIST,['elbow'],'trapezoid','Os trapezoideum','trapezoid kemik',undefined,{view:'front',aliases:['multangulum minus','karpal','el bileği kemikleri']}),
 bone(WRIST,['elbow'],'capitate','Os capitatum','başlı kemik',undefined,{view:'front',aliases:['kapitat','karpal','el bileği kemikleri']}),
 bone(WRIST,['elbow'],'hamate','Os hamatum','çengelli kemik',undefined,{view:'front',aliases:['hamat','hamulus','guyon','karpal','el bileği kemikleri']}),
 bone(HAND,['elbow'],'first metacarpal bone','Os metacarpale I','başparmağın tarak kemiği',undefined,{view:'front',aliases:['metakarp','metakarpal']}),
 bone(HAND,['elbow'],'metacarpal bones','Ossa metacarpi II–V','2–5. el tarak kemikleri',range(2,5,'metacarpal bone'),{kind:'Kemik grubu',view:'back',aliases:['metakarp','metakarpal','yumruk kemikleri']}),
 bone(HAND,['elbow'],'proximal phalanges of hand','Phalanges proximales manus','el parmaklarının kök kemikleri',['thumb',...FINGERS].map(f=>`proximal phalanx of ${f}`),{kind:'Kemik grubu',view:'front',aliases:['falanks','proksimal falanks','parmak kemiği']}),
 bone(HAND,['elbow'],'middle phalanges of hand','Phalanges mediae manus','el parmaklarının orta kemikleri',FINGERS.map(f=>`middle phalanx of ${f}`),{kind:'Kemik grubu',view:'front',aliases:['falanks','orta falanks','parmak kemiği']}),
 bone(HAND,['elbow'],'distal phalanges of hand','Phalanges distales manus','el parmaklarının uç kemikleri',['thumb',...FINGERS].map(f=>`distal phalanx of ${f}`),{kind:'Kemik grubu',view:'front',aliases:['falanks','distal falanks','parmak kemiği']}),
 bone(SPINE,['spine'],'atlas','Atlas (C1)','1. boyun omuru',undefined,{view:'back',aliases:['c1','servikal omur','omur']}),
 bone(SPINE,['spine'],'axis','Axis (C2)','2. boyun omuru',undefined,{view:'back',aliases:['c2','aksis','dens','servikal omur','omur']}),
 bone(SPINE,['spine'],'cervical vertebrae','Vertebrae cervicales III–VI','3–6. boyun omurları',range(3,6,'cervical vertebra'),{kind:'Kemik grubu',view:'back',aliases:['c3','c4','c5','c6','servikal omur','omur']}),
 bone(SPINE,['spine'],'seventh cervical vertebra','Vertebra prominens (C7)','7. boyun omuru',undefined,{view:'back',aliases:['c7','servikal omur','omur']}),
 bone(SPINE,['spine'],'thoracic vertebrae','Vertebrae thoracicae','sırt omurları',range(1,12,'thoracic vertebra'),{kind:'Kemik grubu',view:'back',aliases:[...Array.from({length:12},(_,i)=>'t'+(i+1)),'torakal omur','omur']}),
 bone(SPINE,['spine'],'lumbar vertebrae','Vertebrae lumbales','bel omurları',range(1,5,'lumbar vertebra'),{kind:'Kemik grubu',view:'back',aliases:['l1','l2','l3','l4','l5','lomber omur','omur']}),
 bone(SPINE,['spine'],'intervertebral discs','Disci intervertebrales','omurlar arası diskler',['intervertebral disk','intervertebral disk of axis',...range(3,7,'cervical vertebra'),...range(1,11,'thoracic vertebra'),...range(1,5,'lumbar vertebra')].map(n=>n.startsWith('intervertebral')?n:`intervertebral disk of ${n}`),{kind:'Kıkırdak',aliases:['disk','intervertebral disk']}),
 bone(SPINE,['spine','hip'],'sacrum','Os sacrum','sağrı kemiği',undefined,{view:'back',aliases:['sakrum','sakroiliak']}),
 bone(SPINE,['spine','hip'],'coccyx','Os coccygis','kuyruk sokumu kemiği',undefined,{view:'back',aliases:['koksiks','kuyruk sokumu']}),
 bone(PELVIS,['hip'],'hip bone','Os coxae','kalça kemiği',undefined,{aliases:['ilium','ischium','pubis','iskium','pelvis','leğen kemiği','sias','asetabulum']}),
 bone(LEG,['hip','knee'],'femur','Femur','uyluk kemiği',undefined,{view:'front',aliases:['trokanter','femur boynu']}),
 bone(LEG,['knee'],'patella','Patella','diz kapağı kemiği',undefined,{view:'front',aliases:['diz kapağı']}),
 bone(LEG,['knee','ankle'],'tibia','Tibia','kaval kemiği',undefined,{view:'front',aliases:['iç malleol','medial malleol','tuberositas tibiae']}),
 bone(LEG,['knee','ankle'],'fibula','Fibula','kamış kemiği',undefined,{aliases:['dış malleol','lateral malleol']}),
 bone(FOOT,['ankle'],'talus','Talus','aşık kemiği',undefined,{aliases:['tarsal']}),
 bone(FOOT,['ankle'],'calcaneus','Calcaneus','topuk kemiği',undefined,{view:'side',aliases:['kalkaneus','tarsal']}),
 bone(FOOT,['ankle'],'navicular bone of foot','Os naviculare','kayıksı kemik',undefined,{aliases:['naviküler','tarsal']}),
 bone(FOOT,['ankle'],'cuboid bone','Os cuboideum','küp kemik',undefined,{aliases:['küboid','tarsal']}),
 bone(FOOT,['ankle'],'cuneiform bones','Ossa cuneiformia','kamamsı kemikler',['medial','intermediate','lateral'].map(n=>`${n} cuneiform bone`),{kind:'Kemik grubu',aliases:['kuneiform','tarsal']}),
 bone(FOOT,['ankle'],'first metatarsal bone','Os metatarsale I','ayak başparmağının tarak kemiği',undefined,{aliases:['metatars','metatarsal']}),
 bone(FOOT,['ankle'],'metatarsal bones','Ossa metatarsi II–IV','2–4. ayak tarak kemikleri',range(2,4,'metatarsal bone'),{kind:'Kemik grubu',aliases:['metatars','metatarsal','stres kırığı']}),
 bone(FOOT,['ankle'],'fifth metatarsal bone','Os metatarsale V','5. ayak tarak kemiği',undefined,{aliases:['metatars','metatarsal','jones kırığı']}),
 bone(FOOT,['ankle'],'phalanges of big toe','Phalanges hallucis','ayak başparmağı kemikleri',['proximal','distal'].map(n=>`${n} phalanx of big toe`),{kind:'Kemik grubu',aliases:['falanks','halluks']}),
 bone(FOOT,['ankle'],'phalanges of lesser toes','Phalanges digitorum pedis II–V','2–5. ayak parmağı kemikleri',['proximal','middle','distal'].flatMap(n=>TOES.map(t=>`${n} phalanx of ${t}`)),{kind:'Kemik grubu',aliases:['falanks','ayak parmağı']}),
 bone(FOOT,['ankle'],'sesamoid bone of foot','Ossa sesamoidea pedis','ayağın susamsı kemikleri',undefined,{kind:'Kemik grubu',aliases:['sesamoid']}),
 bone(HEAD,['face'],'frontal bone','Os frontale','alın kemiği',undefined,{view:'front',aliases:['kafatası','kranium']}),
 bone(HEAD,['face'],'parietal bone','Os parietale','yan kafa kemiği',undefined,{view:'side',aliases:['kafatası','kranium']}),
 bone(HEAD,['face','spine'],'occipital bone','Os occipitale','art kafa kemiği',undefined,{view:'back',aliases:['oksipital','kafatası','kranium']}),
 bone(HEAD,['face'],'temporal bone','Os temporale','şakak kemiği',undefined,{view:'side',aliases:['mastoid','temporal','kafatası','kranium']}),
 bone(HEAD,['face'],'sphenoid bone','Os sphenoidale','temel kemik',undefined,{view:'side',aliases:['sfenoid','sella turcica','kafatası','kranium']}),
 bone(HEAD,['face'],'ethmoid','Os ethmoidale','kalbur kemik',undefined,{view:'front',aliases:['etmoid','kafatası']}),
 bone(HEAD,['face'],'nasal bone','Os nasale','burun kemiği',undefined,{view:'front'}),
 bone(HEAD,['face'],'maxilla','Maxilla','üst çene kemiği',undefined,{view:'front',aliases:['maksilla','üst çene']}),
 bone(HEAD,['face'],'zygomatic bone','Os zygomaticum','elmacık kemiği',undefined,{view:'three-quarter',aliases:['zigoma']}),
 bone(HEAD,['face'],'palatine bone','Os palatinum','damak kemiği',undefined,{view:'side',aliases:['sert damak']}),
 bone(HEAD,['face'],'vomer','Vomer','sapan kemiği',undefined,{view:'side',aliases:['burun bölmesi']}),
 bone(HEAD,['face'],'mandible','Mandibula','alt çene kemiği',undefined,{aliases:['alt çene','temporomandibular','çene eklemi']}),
 bone(HEAD,['face'],'nasal cartilages','Cartilagines nasi','burun kıkırdakları',['septal nasal cartilage','lateral nasal cartilage','major alar cartilage'],{kind:'Kıkırdak',view:'front',aliases:['burun kıkırdağı','septum']}),
 bone(HEAD,['face'],'teeth','Dentes','dişler',teeth,{kind:'Diş ve diş eti',view:'front',aliases:['diş','kesici','azı','köpek dişi']}),
 bone(HEAD,['face'],'gingiva','Gingiva','diş eti',['gingiva of upper jaw','gingiva of lower jaw'],{kind:'Diş ve diş eti',view:'front',aliases:['diş eti']}),
 bone(NECK,['spine','face'],'hyoid bone','Os hyoideum','dil kemiği',undefined,{view:'front',aliases:['hiyoid','hyoid']}),
 bone(NECK,['spine'],'thyroid cartilage','Cartilago thyroidea','kalkan kıkırdak',undefined,{kind:'Kıkırdak',view:'front',aliases:['adem elması','tiroid kıkırdak','larinks']}),
 bone(NECK,['spine'],'cricoid cartilage','Cartilago cricoidea','halka kıkırdak',undefined,{kind:'Kıkırdak',view:'front',aliases:['krikoid','larinks']}),
 bone(NECK,['spine'],'small laryngeal cartilages','Cartilagines arytenoideae, corniculatae et cuneiformes','gırtlağın küçük kıkırdakları',['arytenoid cartilage','corniculate cartilage','cuneiform cartilage'],{kind:'Kıkırdak',view:'side',aliases:['aritenoid','larinks']}),
];
/** Part name without its side: "Navicular bone of left foot" → "navicular bone of foot". */
export const bareBone=(name:string)=>name.toLowerCase().replace(/\b(?:left|right) /,'').trim();
const byPart=new Map(BONES.flatMap(b=>b.parts.map(p=>[p,b] as const)));
export const boneFor=(name:string)=>byPart.get(bareBone(name));
export const boneByKey=(key:string)=>BONES.find(b=>b.key===key);
/** "Femur · uyluk kemiği" */
export const boneTitle=(b:Bone)=>`${b.name} · ${b.tr}`;
export type BoneSide='left'|'right'|'both';
export const bonePartSide=(name:string)=>/\bleft\b/i.test(name)?'left':/\bright\b/i.test(name)?'right':undefined;
export const boneParts=(atlas:Atlas,key:string,side:BoneSide='both')=>{const parts=new Set(boneByKey(key)?.parts);return atlas.parts.filter((p:Part)=>p.system==='skeletal'&&parts.has(bareBone(p.name))&&(side==='both'||!bonePartSide(p.name)||bonePartSide(p.name)===side));};
export const bonePaired=(atlas:Atlas,key:string)=>boneParts(atlas,key).some(p=>bonePartSide(p.name));
/** Limb bones open on one side: both hands or feet together would be too small to study. */
export const boneStartSide=(atlas:Atlas,key:string):BoneSide=>bonePaired(atlas,key)&&![HEAD,NECK,CHEST,SPINE].includes(boneByKey(key)!.group)?'right':'both';
/** Every card that covers these parts; empty when one of them is not part of the skeleton. */
export const bonesIn=(parts:Pick<Part,'name'|'system'>[])=>parts.every(p=>p.system==='skeletal')?[...new Set(parts.flatMap(p=>boneFor(p.name)??[]))]:[];
const ORDER=Object.fromEntries(ORDINALS.map((n,i)=>[n,i+1])),DIGITS:Record<string,string>={thumb:'başparmak','index finger':'işaret parmağı','middle finger':'orta parmak','ring finger':'yüzük parmağı','little finger':'küçük parmak','big toe':'ayak başparmağı','second toe':'2. ayak parmağı','third toe':'3. ayak parmağı','fourth toe':'4. ayak parmağı','little toe':'5. ayak parmağı'};
const FIXED:Record<string,string>={manubrium:'Manubrium sterni','body of sternum':'Corpus sterni','xiphoid process':'Processus xiphoideus','intervertebral disk':'T12–L1 diski','intervertebral disk of axis':'Axisin altındaki disk (C2–C3)','medial cuneiform bone':'Os cuneiforme mediale','intermediate cuneiform bone':'Os cuneiforme intermedium','lateral cuneiform bone':'Os cuneiforme laterale','septal nasal cartilage':'Septum kıkırdağı','lateral nasal cartilage':'Yan burun kıkırdağı','major alar cartilage':'Büyük kanat kıkırdağı','gingiva of upper jaw':'Üst çene diş eti','gingiva of lower jaw':'Alt çene diş eti','arytenoid cartilage':'Aritenoid kıkırdak','corniculate cartilage':'Kornikulat kıkırdak','cuneiform cartilage':'Kuneiform kıkırdak'};
/** Turkish name of one part of the model, without its side. */
export function bonePartLabel(name:string){
 const bare=bareBone(name),card=byPart.get(bare);if(!card)return;
 if(FIXED[bare])return FIXED[bare];
 const digit=bare.match(/^(proximal|middle|distal) phalanx of (.+)$/);if(digit)return `${{proximal:'Proksimal',middle:'Orta',distal:'Distal'}[digit[1]]} falanks · ${DIGITS[digit[2]]}`;
 const disc=bare.match(/^intervertebral disk of (\w+) (cervical|thoracic|lumbar) vertebra$/);if(disc)return `${discLevel(disc[2],ORDER[disc[1]])} diski`;
 const tooth=bare.match(/^(upper|lower) (.+) tooth$/);if(tooth)return `${tooth[1]==='upper'?'Üst':'Alt'} ${({'central secondary incisor':'orta kesici','lateral secondary incisor':'yan kesici','secondary canine':'köpek dişi','first secondary premolar':'1. küçük azı','second secondary premolar':'2. küçük azı','first secondary molar':'1. büyük azı','second secondary molar':'2. büyük azı'} as Record<string,string>)[tooth[2]]}`;
 const counted=bare.match(/^(\w+) (cervical vertebra|thoracic vertebra|lumbar vertebra|rib|costal cartilage|metacarpal bone|metatarsal bone)$/),n=counted&&ORDER[counted[1]];
 if(n)return ({'cervical vertebra':`C${n} omuru`,'thoracic vertebra':`T${n} omuru`,'lumbar vertebra':`L${n} omuru`,rib:`${n}. kaburga`,'costal cartilage':`${n}. kaburga kıkırdağı`,'metacarpal bone':`${n}. metakarp`,'metatarsal bone':`${n}. metatars`} as Record<string,string>)[counted[2]];
 return card.parts.length===1?`${card.name} · ${card.tr}`:card.name;
}
/** The model names a disc after the vertebra above it. */
function discLevel(region:string,n:number){const letter={cervical:'C',thoracic:'T',lumbar:'L'}[region]!,last={C:7,T:12,L:5}[letter]!;return `${letter}${n}–${n<last?letter+(n+1):{C:'T1',T:'L1',L:'S1'}[letter]}`;}
