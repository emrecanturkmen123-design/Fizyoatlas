/** What each painted area does. `muscles` are muscle card keys; `ligaments` is plain text. */
export interface AreaInfo {name:string;tr:string;about:string;muscles:string[];muscleNote:string;ligaments?:string;joint?:string;touch:string;clinical?:string}
const sp=(id:string,title:string):[string,string]=>[`StatPearls · ${title}`,`https://www.ncbi.nlm.nih.gov/books/${id}/`];
export const BONE_AREA_INFO:Record<string,{areas:Record<string,AreaInfo>;sources:[string,string][]}>={
 scapula:{areas:{
  acromion:{name:'Acromion',tr:'omuz çıkıntısı',about:'Omzun kemik çatısıdır. Spina scapulae dışa doğru genişleyerek acromionu yapar; omuz ekleminin üstünü örter ve kasların kolu kaldırırken çektiği sağlam bir tutunma yeri sağlar.',
   muscles:['deltoid','trapezius'],muscleNote:'Deltoideusun orta lifleri buradan başlar, trapeziusun bir bölümü burada sonlanır.',ligaments:'Lig. coracoacromiale (coracoide uzanır) ve lig. acromioclaviculare.',joint:'Clavicula ile akromioklaviküler eklemi yapar.',
   touch:'Omzun en üst ve dış ucundaki yassı kemiktir. Spinayı parmakla dışa doğru izleyince ona ulaşılır.',clinical:'Altındaki dar aralıktan supraspinatus tendonu geçer. Bu yüzden kolu yukarı kaldırırken olan ağrılarda bu bölgeye bakılır.'},
  coracoid:{name:'Processus coracoideus',tr:'gaga çıkıntısı',about:'Öne doğru kıvrılan kanca biçimli çıkıntıdır. Omzun önünde kasları ve bağları bir araya toplar; clavicula ile scapulayı birbirine bağlayan güçlü bağlar buraya tutunur.',
   muscles:['pectoralis minor','coracobrachialis','biceps brachii'],muscleNote:'Pectoralis minor burada sonlanır. Coracobrachialis ve bicepsin kısa başı ucundan birlikte başlar.',ligaments:'Lig. coracoclaviculare, lig. coracoacromiale ve lig. coracohumerale.',
   touch:'Claviculanın dış bölümünün hemen altında, derinde sert bir çıkıntı olarak bulunur. Sağlıklı kişide de basınca hassas olabilir.'},
  spine:{name:'Spina scapulae',tr:'kürek kemiği sırtı',about:'Arka yüzü boydan boya geçen çıkıntılı sırttır. Üstteki ve alttaki çukuru birbirinden ayırır; trapezius ile deltoideusun kuvvetini kemiğe aktarır.',
   muscles:['trapezius','deltoid'],muscleNote:'Trapezius üst kenarında sonlanır, deltoideusun arka lifleri alt kenarından başlar.',
   touch:'Deri altında kolayca bulunur. İç kenardan başlayıp dışa ve yukarı, acromiona doğru izlenir. İç ucu yaklaşık T3–T4 hizasındadır.'},
  glenoid:{name:'Cavitas glenoidalis',tr:'eklem çukuru',about:'Humerus başının oturduğu sığ çukurdur. Sığ olduğu için omuz çok geniş hareket eder; çevresindeki kıkırdak halka (labrum) çukuru derinleştirir.',
   muscles:['biceps brachii','triceps brachii'],muscleNote:'Kaslar çukurun içine tutunmaz: bicepsin uzun başı hemen üstündeki, tricepsin uzun başı hemen altındaki çıkıntıdan başlar.',joint:'Humerus başı ile omuz (glenohumeral) eklemini yapar.',
   touch:'Kasların ve eklemin içinde kaldığı için elle bulunmaz.',clinical:'Çukur sığ olduğundan omuz kolay çıkar. Çıkıkların büyük çoğunluğu öne doğrudur.'},
  'inferior-angle':{name:'Angulus inferior',tr:'alt köşe',about:'Kemiğin en alt ucudur. Kol kaldırılırken bu köşe dışa ve öne kayar; kürek kemiğinin dönüşü en kolay buradan izlenir.',
   muscles:['teres major','serratus anterior'],muscleNote:'Teres major arka yüzünden başlar. Serratus anteriorun alt lifleri ön (kaburga) yüzünde sonlanır ve köşeyi öne çeker.',
   touch:'Kol yanda dururken kemiğin alt ucu olarak kolayca bulunur. Yaklaşık T7–T8 hizasındadır; kişiden kişiye değişir.',clinical:'Serratus anterior zayıfsa iç kenar ve alt köşe sırttan uzaklaşıp belirginleşir. Buna kanat skapula denir.'},
  supraspinous:{name:'Fossa supraspinata',tr:'sırt üstü çukuru',about:'Spinanın üstündeki çukurdur. Supraspinatus kasına yatak olur; bu kas kolu yana açmaya başlatır ve humerus başını çukurda tutar.',
   muscles:['supraspinatus'],muscleNote:'Supraspinatus çukurun tabanından başlar.',
   touch:'Kemik doğrudan hissedilmez. Spinanın hemen üstünde, trapeziusun altında supraspinatusun gövdesi bulunur.',clinical:'N. suprascapularis bu çukurdan geçer. Üst kenardaki çentikte sıkışırsa hem supraspinatus hem infraspinatus zayıflayabilir.'},
  infraspinous:{name:'Fossa infraspinata',tr:'sırt altı çukuru',about:'Spinanın altındaki geniş çukurdur. Infraspinatus kasına yatak olur; bu kas kolu dışa döndürür ve humerus başını yerinde tutar.',
   muscles:['infraspinatus'],muscleNote:'Infraspinatus çukurun büyük bölümünden başlar. Teres minor ve teres major, çukurun yanındaki dış kenar şeridine tutunur.',
   touch:'Kemik ince bir kas tabakasının altındadır. Spinanın altında, iç kenar ile dış kenar arasında bulunur.',clinical:'Yalnız infraspinatus erimişse sinirin spinanın dış ucundaki çentikte sıkıştığı düşünülür.'},
  subscapular:{name:'Fossa subscapularis',tr:'kaburga yüzü çukuru',about:'Kaburgalara bakan ön yüzdeki geniş, sığ çukurdur. Subscapularis kasına yatak olur; bu kas kolu içe döndürür. Kürek kemiği bu yüzüyle göğüs kafesinin üstünde kayar.',
   muscles:['subscapularis','serratus anterior'],muscleNote:'Subscapularis çukurdan başlar. Serratus anterior çukurun içine değil, iç kenarının ön yüzüne tutunur.',
   touch:'Kaburgalarla kemik arasında kaldığı için elle bulunmaz; yalnız dış kenarına koltuk altından yaklaşılabilir.'},
 },sources:[sp('NBK538319','Scapula anatomisi'),sp('NBK513259','Kemik işaret noktaları'),sp('NBK537018','Omuz eklemi'),sp('NBK557880','N. suprascapularis'),sp('NBK559151','N. suprascapularis yaralanması'),sp('NBK531457','Serratus anterior'),sp('NBK580487','Teres major'),['Coracoacromial bağ · derleme (PMC5415041)','https://pmc.ncbi.nlm.nih.gov/articles/PMC5415041/'],['Alt köşenin omurga hizası · derleme (PubMed 25729566)','https://pubmed.ncbi.nlm.nih.gov/25729566/']]},
};
