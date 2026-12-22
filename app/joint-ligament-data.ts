import type {View} from './anatomy';
type Source={label:string;url:string};
type Wrong=[choice:string,reason:string];
/** A question with its answer, the reason and three wrong choices with theirs. */
export type Contrast=[prompt:string,answer:string,why:string,...wrong:[Wrong,Wrong,Wrong]];
/** `bones`: names without a side are read as "<side> <name>"; {side} and midline bones are written in full.
 * `midline`: one structure for both sides of the body. */
export interface JointLigament {key:string;name:string;kind:'Bağ'|'Labrum'|'Aponevroz';region:string;aliases:string[];note:string;bones:string[];view:View;midline?:true;attachment:string;action:string;clinical:string;fact:Contrast;quiz:Contrast;sources:Source[]}
const book=(id:string,label:string):Source=>({label:label+' · StatPearls',url:`https://www.ncbi.nlm.nih.gov/books/${id}/`});
const SHOULDER='Omuz';
const STILL=' Z-Anatomy kaynağından kemiklere göre hizalanmış durağan referans yüzeydir; hasar, gerilim veya hareket göstermez.';
export const JOINT_LIGAMENTS:readonly JointLigament[]=[
 {key:'glenohumeral ligaments',name:'Glenohumeral bağlar',kind:'Bağ',region:SHOULDER,aliases:['glenohumeral bağ','sghl','mghl','ighl','omuz kapsül bağları'],bones:['scapula','humerus'],view:'front',
  note:'Üst, orta ve alt glenohumeral bağ birlikte gösterilir.'+STILL,
  attachment:'Glenoid kenarı ve labrumdan humerusun boynuna ve tuberculum minus bölgesine uzanan üst, orta ve alt üç banttan oluşur.',
  action:'Omuz kapsülünü önden ve alttan güçlendirir. Üst bant kol gövdenin yanındayken, alt bant kol yana kaldırılmışken humerus başının kaymasını sınırlar.',
  clinical:'Omuz öne çıktığında alt bağın ön bölümü ve ön-alt labrum etkilenebilir. İnstabilite öykü, muayene ve gerektiğinde görüntülemeyle değerlendirilir.',
  fact:['Kol yana kaldırıldığında humerus başını önde ve altta en çok hangi bağ tutar?','Alt glenohumeral bağ','Alt bağ kapsülün altında bir hamak gibi durur ve abdüksiyonda gerilir.',['Üst glenohumeral bağ','Üst bağ kol gövdenin yanındayken daha çok görev alır.'],['Korakoklavikular bağ','Bu bağ claviculayı scapulaya bağlar, humerusa ulaşmaz.'],['Korakoakromiyal bağ','Bu bağ scapulanın iki çıkıntısını birleştirir, kapsülü güçlendirmez.']],
  quiz:['Omuz öne çıktıktan sonra hangi yapıların etkilendiği düşünülür?','Alt glenohumeral bağın ön bölümü ve ön-alt labrum','Humerus başı öne ve aşağı kayarken bu bölgeyi zorlar; tanı muayene ve görüntülemeyle tamamlanır.',['Yalnız akromiyoklavikular bağ','Bu bağ clavicula ile acromion arasındadır; AC yaralanmasında etkilenir.'],['Yalnız korakoakromiyal bağ','Bu bağ eklemin üstünde bir kemer oluşturur; öne çıkığın tipik yaralanması değildir.'],['Yalnız biseps uzun baş tendonu','Tendon etkilenebilir ama öne çıkığın tipik bölgesi ön-alt kapsül ve labrumdur.']],
  sources:[book('NBK537018','Glenohumeral eklem'),book('NBK538234','Ön omuz instabilitesi')]},
 {key:'glenoid labrum',name:'Glenoid labrum',kind:'Labrum',region:SHOULDER,aliases:['labrum','omuz labrumu'],bones:['scapula','humerus'],view:'front',
  note:'Scapulanın eklem çukurunu çevreleyen halka gösterilir.'+STILL,
  attachment:'Cavitas glenoidalisin kenarını halka biçiminde çevreler. Üstte biseps uzun baş tendonuyla bağlantılıdır.',
  action:'Sığ eklem çukurunu derinleştirir ve glenohumeral bağlara tutunma yeri sağlar.',
  clinical:'Labrum bağ veya tendon değil, fibrokartilaj bir halkadır. Yırtık yeri tek bir testle belirlenmez.',
  fact:['Glenoid labrum eklem çukurunu nasıl değiştirir?','Kenarını yükselterek derinleştirir','Humerus başı büyük, glenoid sığdır; halka biçimli labrum temas alanını artırır.',['Kemik yüzeyini kapatarak düzleştirir','Labrum kenarda durur; yüzeyi kaplayan doku eklem kıkırdağıdır.'],['Eklemi önde ve arkada iki boşluğa ayırır','Labrum eklemi bölen bir disk değildir.'],['Humerus başını sararak daraltır','Labrum humerusa değil scapulaya tutunur.']],
  quiz:['Labrum yırtığı şüphesinde hangi yaklaşım doğrudur?','Öykü, birkaç test ve gerekirse görüntülemeyi birleştirmek','Tek bir provokasyon testi yırtığı kesinleştirmez veya dışlamaz.',['Tek bir pozitif testle tanıyı kesinleştirmek','Testler tek başına yeterince ayırt edici değildir.'],['Tek bir negatif testle yırtığı dışlamak','Negatif test yırtık olmadığını göstermez.'],['Yalnız ağrının yerine bakarak karar vermek','Omuz ağrısının yeri birçok yapıda benzerdir.']],
  sources:[book('NBK537018','Glenohumeral eklem'),book('NBK538234','Ön omuz instabilitesi')]},
 {key:'acromioclavicular ligament',name:'Akromiyoklavikular bağ',kind:'Bağ',region:SHOULDER,aliases:['ac bağ','ac bağı','akromioklavikular bağ'],bones:['scapula','clavicle'],view:'three-quarter',
  note:'Akromiyoklavikular eklemin üstündeki bağ gösterilir.'+STILL,
  attachment:'Acromion ile claviculanın dış ucu arasında, eklemin üstünde uzanır.',
  action:'Akromiyoklavikular eklemin yatay yöndeki, yani öne ve arkaya olan stabilitesini sağlar.',
  clinical:'Omuz üstüne düşmede yaralanabilir. AC yaralanmasının derecesi korakoklavikular bağın durumuna ve claviculanın yer değiştirmesine de bağlıdır.',
  fact:['Akromiyoklavikular bağ AC eklemin en çok hangi yöndeki stabilitesini sağlar?','Yatay yön (öne ve arkaya)','Bağ eklemin hemen üstünde yatay uzanır; dikey yönü korakoklavikular bağ tutar.',['Dikey yön (yukarı ve aşağı)','Claviculanın yükselmesini korakoklavikular bağ sınırlar.'],['Humerus başının öne kayması','Bunu glenohumeral bağlar sınırlar.'],['Scapulanın göğüs duvarından ayrılması','Bunu serratus anterior kası önler.']],
  quiz:['AC eklem yaralanmasında claviculanın dış ucu belirgin yükselmişse ne düşünülür?','Korakoklavikular bağın da kopmuş olması','Yalnız AC bağ yaralandığında dikey yönde belirgin ayrışma beklenmez.',['Yalnız akromiyoklavikular bağın gerilmesi','Hafif yaralanmada clavicula belirgin yükselmez.'],['Yalnız glenoid labrumun yırtılması','Labrum omuz eklemindedir, claviculayı tutmaz.'],['Yalnız korakoakromiyal bağın kopması','Bu bağ claviculaya tutunmaz.']],
  sources:[book('NBK499858','Akromiyoklavikular eklem'),book('NBK493188','AC eklem yaralanması')]},
 {key:'coracoclavicular ligament',name:'Korakoklavikular bağ',kind:'Bağ',region:SHOULDER,aliases:['cc bağ','konoid bağ','trapezoid bağ','conoid','trapezoid'],bones:['scapula','clavicle'],view:'front',
  note:'Konoid ve trapezoid bölüm birlikte gösterilir.'+STILL,
  attachment:'Processus coracoideustan claviculanın dış bölümünün alt yüzüne uzanır. Konoid bölüm iç-arkada, trapezoid bölüm dış-öndedir.',
  action:'Claviculanın scapulaya göre yukarı kaymasını sınırlar; AC eklemin dikey stabilitesini sağlar.',
  clinical:'İleri AC yaralanmalarında bu bağ da kopar ve claviculanın dış ucu yükselir.',
  fact:['Korakoklavikular bağın iki bölümü hangileridir?','Konoid ve trapezoid','Konoid iç-arkada, trapezoid dış-öndedir; ikisi de processus coracoideustan claviculaya çıkar.',['Üst ve alt glenohumeral','Bunlar omuz kapsülünü güçlendiren bağlardır.'],['Akromiyal ve klaviküler','Bunlar deltoid kasının bölümleridir.'],['Uzun ve kısa baş','Bunlar biseps kasının başlarıdır.']],
  quiz:['Korakoklavikular bağ koptuğunda en tipik görünüm hangisidir?','Claviculanın dış ucunun yukarıda kalması','Bağ, claviculayı scapulaya doğru aşağıda tutar; kopunca omuz aşağı iner ve clavicula belirginleşir.',['Humerus başının öne çıkması','Bu omuz çıkığıdır; glenohumeral bağ ve labrum etkilenir.'],['Scapulanın medial kenarının kanatlanması','Kanatlaşma kas veya sinir sorununu düşündürür.'],['Claviculanın iç ucunun öne çıkması','İç uç sternumla eklemleşir; onu başka bağlar tutar.']],
  sources:[book('NBK499858','Akromiyoklavikular eklem'),book('NBK493188','AC eklem yaralanması')]},
 {key:'coracoacromial ligament',name:'Korakoakromiyal bağ',kind:'Bağ',region:SHOULDER,aliases:['korakoakromial bağ','ca bağ','korakoakromiyal ark'],bones:['scapula','humerus'],view:'three-quarter',
  note:'Processus coracoideus ile acromion arasındaki bant gösterilir.'+STILL,
  attachment:'Aynı kemiğin iki çıkıntısını, processus coracoideus ile acromionu birleştirir.',
  action:'Acromion ve coracoid ile birlikte humerus başının ve rotator manşetin üstünde koruyucu bir kemer oluşturur.',
  clinical:'Kemerin altından supraspinatus tendonu ve subakromiyal bursa geçer. Omuz ağrısının nedeni yalnız bu geçidin darlığıyla açıklanmaz.',
  fact:['Korakoakromiyal bağın diğer omuz bağlarından farkı nedir?','Aynı kemiğin iki çıkıntısını birleştirmesi','Processus coracoideus ve acromion ikisi de scapulaya aittir; bağ bu yüzden bir eklemi geçmez.',['Humerusu claviculaya bağlaması','Bu iki kemik arasında doğrudan bağ yoktur.'],['Claviculayı sternuma bağlaması','Bunu sternoklavikular bağlar yapar.'],['Humerus başının içine tutunması','Bağ humerusa tutunmaz.']],
  quiz:['Korakoakromiyal kemerin altındaki ağrı nasıl yorumlanır?','Tek nedene bağlanmadan, yük ve işlevle birlikte','Kemerin altındaki aralık tek başına ağrının nedenini açıklamaz.',['Her zaman kemik sürtünmesinin kanıtı olarak','Ağrı kemiğin tendonu aşındırdığını kanıtlamaz.'],['Bağın kopmuş olduğunun göstergesi olarak','Bu bağın kopması omuz ağrısının olağan nedeni değildir.'],['Kolun hiç kaldırılmaması gerektiği şeklinde','Uygun ve kademeli yüklenme çoğu zaman tedavinin parçasıdır.']],
  sources:[book('NBK537018','Glenohumeral eklem'),book('NBK499858','Akromiyoklavikular eklem')]},
];
