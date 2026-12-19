import type {WorkspaceRoute} from './workspace-route';

const pmc=(id:string)=>'https://pmc.ncbi.nlm.nih.gov/articles/PMC'+id+'/';
// Paraphrased from the linked pages; checked 19 December 2026.
export const GONIOMETRY_SOURCES={
 protocol:{label:'Standart gonyometri protokolü · yerleşim ve AAOS beklenen değerleri',url:pmc('13392859')},
 shoulder:{label:'Omuz gonyometrisi yer işaretleri',url:pmc('6514956')},
 elbow:{label:'Dirsek gonyometrisi yer işaretleri',url:pmc('9219316')},
 wrist:{label:'El bileği gonyometrisi yer işaretleri',url:pmc('13608598')},
 forearm:{label:'Önkol rotasyonu yer işaretleri',url:pmc('4920970')},
 table:{label:'McGraw-Hill Medical · hareket açıklığı tablosu',url:'https://highered.mheducation.com/sites/0071474013/student_view0/chapter8/goniometry.html'},
 cdc:{label:'CDC · normal eklem hareket açıklığı çalışması',url:'https://archive.cdc.gov/www_cdc_gov/ncbddd/jointrom/index.html'},
 cfr:{label:'38 CFR 4.71a · omurganın normal hareket açıklığı (ABD mevzuatı)',url:'https://www.law.cornell.edu/cfr/text/38/4.71a'},
 neckPlacement:{label:'Servikal gonyometri yerleşimi · klinik çalışma kaydı NCT05916794',url:'https://clinicaltrials.gov/study/NCT05916794'},
 neckPain:{label:'Kronik boyun ağrısında gonyometri · Araujo ve ark. 2024',url:'https://doi.org/10.1186/s12891-024-07775-6'},
 neckHealthy:{label:'Sağlıklı gençlerde servikal gonyometri · Farooq ve ark. 2016',url:pmc('4859044')},
 crom:{label:'CROM cihazı güvenirliği · Wolan-Nieroda ve ark. 2020',url:pmc('7306852')},
 asas:{label:'ASAS el kitabı · omurga hareketliliği ölçümleri',url:'https://www.asas-group.org/wp-content/uploads/2020/07/ASAS-handbook.pdf'},
 mobility:{label:'MOBILITY çalışması · 20–69 yaş referans aralıkları (Ramiro, doktora tezi, bölüm 3)',url:'https://pure.uva.nl/ws/files/2442974/156198_Ramiro_thesis_with_cover.pdf'},
 rockhurst:{label:'Rockhurst Üniversitesi · lomber hareket açıklığı ölçümü',url:'https://rockhurstclinicalexam.weebly.com/lumbar-spine-rom.html'},
 tape:{label:'Schober ve çift inklinometre güvenirliği · MacDermid ve ark. 2014',url:pmc('4209501')},
 thoracic:{label:'Oturarak torakal rotasyon ölçümü · Johnson ve ark. 2012',url:pmc('3418115')},
} as const;
export type GoniometrySource=keyof typeof GONIOMETRY_SOURCES;
export const GONIOMETRY_JOINTS={shoulder:'Omuz',elbow:'Dirsek ve önkol',wrist:'El bileği',hip:'Kalça',knee:'Diz',ankle:'Ayak bileği',neck:'Boyun',trunk:'Gövde ve bel'} as const;
export type GoniometryJoint=keyof typeof GONIOMETRY_JOINTS;
export interface GoniometryMove {
 id:string;joint:GoniometryJoint;name:string;title:string;
 position:string;axis:string;fixed:string;moving:string;action:string;avoid:string;
 /** The caution is general practice advice, not taken from the linked protocol. */
 general?:true;
 /** Expected end of range in degrees; AAOS through the protocol unless expectedFrom says otherwise. */
 expected:number;expectedFrom?:'table'|'cfr';
 /** Value in the McGraw-Hill table. */
 table?:number;
 /** CDC means for ages 20–44: women, men. */
 cdc?:readonly [string,string];
 /** Angle between the two arms in the starting position. */
 start?:90;
 /** Values measured with other methods or in other groups. */
 also?:readonly string[];
 /** Card keys of the muscles that produce the movement. */
 muscles?:readonly string[];
 /** Placements other sources accept; never offered as a wrong answer. */
 accept?:readonly string[];
 note?:string;sources:readonly GoniometrySource[];model?:WorkspaceRoute;
}
const shoulderRotation={position:'Sırtüstü; omuz 90° abdüksiyonda, dirsek 90° fleksiyonda. Humerus masayla aynı hizada.',axis:'Ulnanın olekranon çıkıntısı',fixed:'Yere dik',moving:'Ulna boyunca, ulnar stiloid çıkıntıya doğru',avoid:'Skapula harekete katıldığında dur.'};
const hipRotation={position:'Masa kenarında oturur; kalça ve diz 90° fleksiyonda, bacak serbest sarkar.',axis:'Patellanın ortası',fixed:'Yere dik',moving:'Tibianın ön orta hattı',avoid:'Kalça abdüksiyonu, addüksiyonu ve gövdenin yana eğilmesi.'};
const hipFrontal={axis:'Ölçülen taraftaki spina iliaca anterior superior (SIAS)',fixed:'Karşı taraftaki SIAS’a doğru',moving:'Femurun ön orta hattı, patellanın ortasına doğru',start:90 as const};
const ankle={position:'Masa kenarında oturur; kalça ve diz 90° fleksiyonda, bacak serbest sarkar.',axis:'Lateral malleol',fixed:'Fibulanın lateral orta hattı, fibula başına doğru',moving:'Ayağın dış kenarı, 5. metatarsa paralel',start:90 as const};
const neck={position:'Oturur; sırtı sandalyeye dayalı, kalça ve dizler 90° fleksiyonda. Gövde sabit kalır.',expectedFrom:'cfr' as const,model:{lesson:'spine' as const}};
const neckSagittal={...neck,axis:'Dış kulak yolu',fixed:'Yere dik',moving:'Burun tabanı',start:90 as const,accept:['C7 spinöz çıkıntısı','Burun ucu'],avoid:'Gövdenin sandalyeden ayrılması ve çenenin yalnız öne itilmesi.',general:true as const,
 note:'Araujo ve arkadaşları başka bir yerleşim kullanır: eksen C7 düzeyinde, hareketli kol kulak memesinde. İki yöntemin sonucunu birbirine karıştırma; kullandığını kayda yaz.'};
const trunk={expectedFrom:'cfr' as const,model:{lesson:'spine' as const}};
const trunkSagittal={...trunk,position:'Ayakta, dizler düz.',axis:'En alt kaburga düzeyinde orta aksiller çizgi',fixed:'Yere dik',moving:'Gövdenin orta aksiller çizgisi'};
export const GONIOMETRY:readonly GoniometryMove[]=[
 {id:'shoulder-flexion',joint:'shoulder',name:'Fleksiyon',title:'Omuz fleksiyonu',position:'Sırtüstü. Skapulayı stabilize et.',axis:'Akromionun lateral yüzü',fixed:'Gövdenin lateral orta hattı',moving:'Humerusun lateral orta hattı, lateral epikondile doğru',action:'Dirsek düz, kolu sagittal düzlemde öne ve yukarı kaldırır.',avoid:'Skapula elevasyonu veya bel çukurunun artması başladığında dur.',expected:180,table:180,cdc:['172,0','168,8'],sources:['protocol','shoulder','table','cdc'],model:{lesson:'shoulder',motion:'flexion'}},
 {id:'shoulder-extension',joint:'shoulder',name:'Ekstansiyon',title:'Omuz ekstansiyonu',position:'Yüzüstü. Skapulayı stabilize et.',axis:'Akromionun lateral yüzü',fixed:'Gövdenin lateral orta hattı',moving:'Humerusun lateral orta hattı, lateral epikondile doğru',action:'Dirsek düz, kolu masadan arkaya kaldırır.',avoid:'Skapulanın harekete katılması.',expected:60,table:40,sources:['protocol','table'],model:{lesson:'shoulder',motion:'extension'}},
 {id:'shoulder-abduction',joint:'shoulder',name:'Abdüksiyon',title:'Omuz abdüksiyonu',position:'Oturur.',axis:'Akromionun ön yüzü',fixed:'Sternumun orta hattına paralel',moving:'Humerusun ön orta hattı, dirseğe doğru',action:'Kolu frontal düzlemde yana ve yukarı kaldırır.',avoid:'Gövdenin yana eğilmesi ve omuzun yükselmesi.',expected:180,table:180,sources:['protocol','shoulder','table'],model:{lesson:'shoulder',motion:'abduction'}},
 {id:'shoulder-internal',joint:'shoulder',name:'İç rotasyon',title:'Omuz iç rotasyonu',...shoulderRotation,action:'Önkolu ayak yönünde masaya indirir.',expected:90,table:80,note:'Skapulanın ne kadar sabitlendiği sonucu değiştirir; yöntemi kayda ekle.',sources:['protocol','shoulder','table'],model:{lesson:'shoulder',motion:'internal'}},
 {id:'shoulder-external',joint:'shoulder',name:'Dış rotasyon',title:'Omuz dış rotasyonu',...shoulderRotation,action:'Önkolu baş yönünde masaya indirir.',expected:90,table:90,sources:['protocol','shoulder','table'],model:{lesson:'shoulder',motion:'external'}},
 {id:'elbow-flexion',joint:'elbow',name:'Dirsek fleksiyonu',title:'Dirsek fleksiyonu',position:'Sırtüstü; kol gövdenin yanında.',axis:'Humerusun lateral epikondili',fixed:'Humerusun lateral orta hattı, akromiona doğru',moving:'Radiusun lateral orta hattı, radial stiloid çıkıntıya doğru',action:'Elini omzuna doğru götürür.',avoid:'Kolun gövdeden ayrılması ve omuz fleksiyonu.',expected:150,table:150,cdc:['150,0','144,6'],sources:['protocol','elbow','table','cdc'],model:{lesson:'elbow',motion:'flexion'}},
 {id:'forearm-pronation',joint:'elbow',name:'Pronasyon',title:'Önkol pronasyonu',position:'Oturur; kol gövdeye bitişik, dirsek 90° fleksiyonda. Ölçüm başparmak yukarıdayken başlar.',axis:'Ulnar stiloid çıkıntı',fixed:'Humerusun ön orta hattına paralel, yere dik',moving:'Önkol distalinin dorsal yüzü',action:'Avuç içini aşağı çevirir.',avoid:'Omuzdan rotasyon ve dirseğin gövdeden ayrılması.',expected:80,table:80,cdc:['82,0','76,9'],sources:['protocol','forearm','table','cdc'],model:{lesson:'elbow',motion:'pronation'}},
 {id:'forearm-supination',joint:'elbow',name:'Supinasyon',title:'Önkol supinasyonu',position:'Oturur; kol gövdeye bitişik, dirsek 90° fleksiyonda. Ölçüm başparmak yukarıdayken başlar.',axis:'Ulnar stiloid çıkıntı',fixed:'Humerusun ön orta hattına paralel, yere dik',moving:'Önkol distalinin volar yüzü',action:'Avuç içini yukarı çevirir.',avoid:'Omuzdan rotasyon ve dirseğin gövdeden ayrılması.',expected:80,table:80,cdc:['90,6','85,0'],sources:['protocol','forearm','table','cdc'],model:{lesson:'elbow',motion:'supination'}},
 {id:'wrist-flexion',joint:'wrist',name:'Fleksiyon',title:'El bileği fleksiyonu',position:'Oturur; önkol pronasyonda ve masada destekli, el masa kenarından serbest.',axis:'Triquetrum · bileğin ulnar yanı',fixed:'Ulnanın lateral orta hattı',moving:'5. metakarpın lateral orta hattı',action:'Elini avuç içi yönünde aşağı büker.',avoid:'Önkolun masadan kalkması.',general:true,expected:80,table:60,sources:['protocol','wrist','table'],model:{lesson:'hand',motion:'wrist-flexion'}},
 {id:'wrist-extension',joint:'wrist',name:'Ekstansiyon',title:'El bileği ekstansiyonu',position:'Oturur; önkol pronasyonda ve masada destekli, el masa kenarından serbest.',axis:'Triquetrum · bileğin ulnar yanı',fixed:'Ulnanın lateral orta hattı',moving:'5. metakarpın lateral orta hattı',action:'Elini el sırtı yönünde yukarı kaldırır.',avoid:'Önkolun masadan kalkması.',general:true,expected:70,table:60,sources:['protocol','wrist','table'],model:{lesson:'hand',motion:'wrist-extension'}},
 {id:'wrist-radial',joint:'wrist',name:'Radial deviasyon',title:'Radial deviasyon',position:'Oturur; önkol pronasyonda, el ve önkol masada destekli.',axis:'Kapitatum · bileğin dorsal yüzü',fixed:'Önkolun dorsal orta hattı',moving:'3. metakarpın dorsal orta hattı',action:'Elini başparmak tarafına kaydırır.',avoid:'El bileği fleksiyonu, ekstansiyonu ve önkol rotasyonu.',general:true,expected:20,expectedFrom:'table',table:20,sources:['wrist','table'],model:{lesson:'hand',motion:'radial-deviation'}},
 {id:'wrist-ulnar',joint:'wrist',name:'Ulnar deviasyon',title:'Ulnar deviasyon',position:'Oturur; önkol pronasyonda, el ve önkol masada destekli.',axis:'Kapitatum · bileğin dorsal yüzü',fixed:'Önkolun dorsal orta hattı',moving:'3. metakarpın dorsal orta hattı',action:'Elini küçük parmak tarafına kaydırır.',avoid:'El bileği fleksiyonu, ekstansiyonu ve önkol rotasyonu.',general:true,expected:30,table:30,sources:['protocol','wrist','table'],model:{lesson:'hand',motion:'ulnar-deviation'}},
 {id:'hip-flexion',joint:'hip',name:'Fleksiyon',title:'Kalça fleksiyonu',position:'Sırtüstü, pelvis düz. Pelvisi stabilize et.',axis:'Trochanter major',fixed:'Pelvisin lateral orta hattı',moving:'Femurun lateral orta hattı, lateral femoral kondile doğru',action:'Dizini bükerek uyluğunu karnına yaklaştırır; dizin bükülmesi hamstring gerilimini azaltır.',avoid:'Pelvis hareket etmeye başladığında dur.',expected:120,table:100,cdc:['133,8','130,4'],sources:['protocol','table','cdc'],model:{lesson:'hip',motion:'flexion'}},
 {id:'hip-extension',joint:'hip',name:'Ekstansiyon',title:'Kalça ekstansiyonu',position:'Yüzüstü, pelvis düz, ölçülen tarafta diz ekstansiyonda.',axis:'Trochanter major',fixed:'Pelvisin lateral orta hattı',moving:'Femurun lateral orta hattı, lateral femoral kondile doğru',action:'Uyluğunu masadan kaldırır.',avoid:'Bel çukurunun artması ve pelvis rotasyonu.',expected:20,table:30,cdc:['18,1','17,4'],sources:['protocol','table','cdc'],model:{lesson:'hip',motion:'extension'}},
 {id:'hip-abduction',joint:'hip',name:'Abdüksiyon',title:'Kalça abdüksiyonu',position:'Sırtüstü, bacaklar nötral. İki SIAS’ı aynı hizada tut.',...hipFrontal,action:'Bacağını yana açar.',avoid:'Pelvisin eğilmesi ve gövde kompansasyonu.',expected:40,table:40,sources:['protocol','table'],model:{lesson:'hip',motion:'abduction'}},
 {id:'hip-adduction',joint:'hip',name:'Addüksiyon',title:'Kalça addüksiyonu',position:'Sırtüstü; ölçülen bacağın orta hattı geçebilmesi için karşı bacak hafif abdüksiyonda.',...hipFrontal,action:'Bacağını orta hattın karşısına geçirir.',avoid:'Pelvisin eğilmesi ve gövde kompansasyonu.',expected:20,table:20,sources:['protocol','table'],model:{lesson:'hip',motion:'adduction'}},
 {id:'hip-internal',joint:'hip',name:'İç rotasyon',title:'Kalça iç rotasyonu',...hipRotation,action:'Ayağını dışa götürür; femur içe döner.',expected:45,table:40,note:'Ayak dışa giderken kalça iç rotasyon yapar. Yönü ayağa göre değil femura göre adlandır.',sources:['protocol','table'],model:{lesson:'hip',motion:'internal'}},
 {id:'hip-external',joint:'hip',name:'Dış rotasyon',title:'Kalça dış rotasyonu',...hipRotation,action:'Ayağını orta hatta götürür; femur dışa döner.',expected:45,table:50,note:'Ayak içe giderken kalça dış rotasyon yapar. Yönü ayağa göre değil femura göre adlandır.',sources:['protocol','table'],model:{lesson:'hip',motion:'external'}},
 {id:'knee-flexion',joint:'knee',name:'Fleksiyon',title:'Diz fleksiyonu',position:'Sırtüstü.',axis:'Lateral femoral kondil',fixed:'Femurun lateral orta hattı, büyük trokantere doğru',moving:'Bacağın lateral orta hattı, lateral malleole doğru',action:'Topuğunu kalçasına doğru kaydırır. Tam fleksiyon için kalçanın da bükülmesine izin ver.',avoid:'Kalça rotasyonu ve topuğun masadan kalkması.',general:true,expected:135,table:150,cdc:['141,9','137,7'],note:'Aynı yerleşimle diz ekstansiyonu da kaydedilir. CDC çalışmasında 20–44 yaş ortalaması kadınlarda 1,6°, erkeklerde 1,0° hiperekstansiyondur.',sources:['protocol','table','cdc'],model:{lesson:'knee',motion:'flexion'}},
 {id:'ankle-dorsiflexion',joint:'ankle',name:'Dorsifleksiyon',title:'Ayak bileği dorsifleksiyonu',...ankle,action:'Ayağının ön bölümünü bacağına doğru çeker.',avoid:'İnversiyon, eversiyon, diz veya kalça kompansasyonu.',expected:20,table:20,cdc:['13,8','12,7'],note:'Diz düzken gastroknemius gerilir ve sonuç azalabilir. Dizin konumunu kayda yaz.',sources:['protocol','table','cdc'],model:{lesson:'ankle',motion:'dorsiflexion'}},
 {id:'ankle-plantarflexion',joint:'ankle',name:'Plantar fleksiyon',title:'Ayak bileği plantar fleksiyonu',...ankle,action:'Ayağının ön bölümünü yere doğru uzatır.',avoid:'İnversiyon ve eversiyon.',expected:50,table:40,cdc:['62,1','54,6'],sources:['protocol','table','cdc'],model:{lesson:'ankle',motion:'plantarflexion'}},
 {id:'neck-flexion',joint:'neck',name:'Fleksiyon',title:'Boyun fleksiyonu',...neckSagittal,action:'Çenesini göğsüne yaklaştırır.',expected:45,also:['Evrensel gonyometre, 20–24 yaş 19 kişi: ortalama 44–47°','CROM cihazı, 20–24 yaş 95 öğrenci: ortalama 54–62°'],muscles:['scalenus anterior','sternocleidomastoid'],sources:['neckPlacement','neckPain','cfr','neckHealthy','crom']},
 {id:'neck-extension',joint:'neck',name:'Ekstansiyon',title:'Boyun ekstansiyonu',...neckSagittal,avoid:'Gövdenin arkaya yaslanması ve sırtın ekstansiyonu.',action:'Başını arkaya götürür.',expected:45,also:['Evrensel gonyometre, 20–24 yaş 19 kişi: ortalama 43–49°','CROM cihazı, 20–24 yaş 95 öğrenci: ortalama 84–91°'],muscles:['splenius capitis','semispinalis capitis','longissimus'],sources:['neckPlacement','neckPain','cfr','neckHealthy','crom']},
 {id:'neck-lateral',joint:'neck',name:'Lateral fleksiyon',title:'Boyun lateral fleksiyonu',...neck,axis:'C7 spinöz çıkıntısı',fixed:'Yere dik',moving:'Başın arka orta hattı, oksipital çıkıntıya doğru',action:'Kulağını omzuna yaklaştırır; yüzü öne bakmaya devam eder.',avoid:'Omzun kulağa yükselmesi, başın dönmesi ve gövdenin eğilmesi.',general:true,expected:45,also:['Evrensel gonyometre, 20–24 yaş 19 kişi: ortalama 31–37°','CROM cihazı, 20–24 yaş 95 öğrenci: ortalama 45–52°'],muscles:['scalenus medius','scalenus anterior','sternocleidomastoid','levator scapulae'],note:'Sabit kol torakal spinöz çıkıntıların üzerinde, yere dik durur. Sağ ve solu ayrı ölç.',sources:['neckPlacement','neckPain','cfr','neckHealthy','crom']},
 {id:'neck-rotation',joint:'neck',name:'Rotasyon',title:'Boyun rotasyonu',...neck,axis:'Başın tepesinin ortası',fixed:'İki akromion arasındaki çizgiye paralel',moving:'Burun ucu',start:90,accept:['Burun tabanı','Başlangıçtaki omuz çizgisine paralel, dönülen yönün tersine'],action:'Çenesi yere paralel kalarak başını yana çevirir.',avoid:'Omuzların başla birlikte dönmesi ve başın yana eğilmesi.',general:true,expected:80,also:['Evrensel gonyometre, 20–24 yaş 19 kişi: ortalama 63–68°','MOBILITY, oturarak ortanca: 25 yaşta 81°, 65 yaşta 67°'],muscles:['splenius capitis','sternocleidomastoid','semispinalis capitis'],note:'Splenius capitis başı kendi tarafına, sternokleidomastoid karşı tarafa çevirir. ASAS yönteminde gonyometre başlangıçta burun hizasına konur ve iki denemenin iyisi yazılır.',sources:['neckPlacement','neckPain','cfr','neckHealthy','asas','mobility']},
 {id:'trunk-flexion',joint:'trunk',name:'Fleksiyon',title:'Gövde fleksiyonu',...trunkSagittal,action:'Öne doğru eğilebildiği kadar eğilir.',avoid:'Dizlerin bükülmesi.',general:true,expected:90,also:['Rockhurst Üniversitesi, aynı yerleşim: 80–110°'],muscles:['rectus abdominis','external oblique','internal oblique'],note:'Bu yöntem pelvis ve kalça hareketini de içerir; yalnız bel hareketini göstermez. Lomber hareketi ayırmak için inklinometreyi kullan. Ayakta öne eğilirken hareketi yerçekimi başlatır, sırt ekstansörleri frenler.',sources:['rockhurst','cfr']},
 {id:'trunk-extension',joint:'trunk',name:'Ekstansiyon',title:'Gövde ekstansiyonu',...trunkSagittal,action:'Arkaya doğru eğilebildiği kadar eğilir.',avoid:'Dizlerin bükülmesi ve dengenin bozulması; yakınında dur.',general:true,expected:30,also:['Rockhurst Üniversitesi, aynı yerleşim: 30–45°'],muscles:['iliocostalis','longissimus','spinalis','multifidus','quadratus lumborum'],note:'Bu yöntem pelvis ve kalça hareketini de içerir; yalnız bel hareketini göstermez.',sources:['rockhurst','cfr']},
 {id:'trunk-lateral',joint:'trunk',name:'Lateral fleksiyon',title:'Gövde lateral fleksiyonu',...trunk,position:'Ayakta, dizler düz. Arkasında dur.',axis:'S1 spinöz çıkıntısı',fixed:'Yere dik',moving:'C7 spinöz çıkıntısına doğru',action:'Elini uyluğunun yanından aşağı kaydırarak yana eğilir.',avoid:'Öne eğilme, gövde rotasyonu ve karşı topuğun kalkması.',general:true,expected:30,also:['Rockhurst Üniversitesi, aynı yerleşim: 30–45°'],muscles:['quadratus lumborum','external oblique','internal oblique','iliocostalis','longissimus'],note:'Hareketli kol C7’ye uzanırsa torakal ve lomber hareket birlikte ölçülür. Yalnız lomber bölge için T12’ye hizala.',sources:['rockhurst','cfr']},
 {id:'trunk-rotation',joint:'trunk',name:'Rotasyon',title:'Gövde rotasyonu',...trunk,position:'Oturur; kalça ve dizler 90° fleksiyonda, dizlerin arasında top. Göğsün önündeki çubuğu çapraz kollarla tutar.',axis:'T1 ve T2 spinöz çıkıntılarının ortası',fixed:'Başlangıçtaki omuz çizgisine paralel, dönülen yönün tersine',moving:'Spina scapulaya paralel',accept:['İki akromion arasındaki çizgiye paralel'],action:'Karşısına bakmaya devam ederek gövdesini yana çevirir.',avoid:'Dizlerin ayrılması, başın gövdeyle dönmesi, çubuğun eğilmesi ve dik oturuşun bozulması.',expected:30,also:['Bu yerleşimle, 46 sağlıklı kişi (ortalama 24 yaş): 55,4 ± 9,2°'],muscles:['internal oblique','external oblique','multifidus'],note:'Beklenen 30° ile ölçülen 55° aynı yöntemden gelmez. Sonucu aynı yöntemle yapılmış ölçümlerle karşılaştır. İç oblik gövdeyi kendi tarafına, dış oblik karşı tarafa çevirir.',sources:['thoracic','cfr']},
];
/** 'rom' is the original address of the knee page and keeps working. */
export const goniometryVariant=(id:string)=>id==='knee-flexion'?'rom':'rom-'+id;
export function goniometryMove(variant?:string){return GONIOMETRY.find(m=>goniometryVariant(m.id)===variant);}

const PARTS={axis:'eksen nereye yerleştirilir?',fixed:'sabit kol nereye hizalanır?',moving:'hareketli kol nereye hizalanır?'} as const;
export interface PlacementQuestion {id:string;prompt:string;answer:string;choices:string[];move:string}
function seeded(seed:number){let s=seed>>>0||1;return ()=>{s=(s*1664525+1013904223)>>>0;return s/2**32;};}
function shuffle<T>(values:readonly T[],random:()=>number){const a=[...values];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
/** Five placement questions; wrong options come from other movements, nearest joint first. */
export function placementRound(seed:number,joint?:GoniometryJoint,count=5):PlacementQuestion[]{
 const random=seeded(seed),all=shuffle(GONIOMETRY.flatMap(m=>(Object.keys(PARTS) as (keyof typeof PARTS)[]).map(part=>({m,part}))),random);
 // The knee has three placements of its own; other joints fill the round.
 const pool=joint?[...all.filter(x=>x.m.joint===joint),...all.filter(x=>x.m.joint!==joint)]:all;
 return pool.slice(0,count).map(({m,part})=>{
  const others=[...shuffle(GONIOMETRY.filter(x=>x.joint===m.joint),random),...shuffle(GONIOMETRY.filter(x=>x.joint!==m.joint),random)].map(x=>x[part]);
  // Several placements keep the arm vertical; only one of them may appear in a question.
  const vertical=(text:string)=>/yere dik/i.test(text);
  const wrong=[...new Set(others)].filter(x=>x!==m[part]&&!m.accept?.includes(x)&&!(vertical(m[part])&&vertical(x))).slice(0,3);
  return {id:m.id+':'+part,move:m.id,prompt:`${m.title}: ${PARTS[part]}`,answer:m[part],choices:shuffle([m[part],...wrong],random)};
 });
}
/** Reading tolerance used by the practice: five degrees either way. */
export const readingOk=(value:number,angle:number)=>Number.isFinite(value)&&Math.abs(value-angle)<=5;
