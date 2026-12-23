import {clinicalLearningQuestions} from './clinical-learning-questions';
import {SPINE_QUESTIONS} from './spine-questions';
import type {Region} from './case-schema';
const base='https://openstax.org/books/anatomy-and-physiology-2e/pages/';
const spine=base+'7-3-the-vertebral-column',joints=base+'9-6-anatomy-of-selected-synovial-joints',nerves=base+'13-4-the-peripheral-nervous-system',tissue=base+'12-2-nervous-tissue',limb=base+'8-4-bones-of-the-lower-limb';
type Fact=[string,string,string,string,string,string];
const groups:{region:Region;displayName:string;muscleKey:string;source:string;facts:Fact[]}[]=[
 {region:'spine',displayName:'Omurga temelleri',muscleKey:'latissimus dorsi',source:spine,facts:[
 ['Servikal omur sayısı kaçtır?','7','5','12','8','C1–C7 omurlarıdır. Servikal sinir kökü ise sekiz tanedir; bu iki sayı sık karıştırılır.'],
 ['Torakal omur sayısı kaçtır?','12','7','5','10','Her torakal omur bir kaburga çiftiyle eklemleşir; on iki kaburga çifti sayıyı hatırlatır.'],
 ['Lomber omur sayısı kaçtır?','5','7','12','4','L1–L5 omurlarıdır. Gövde ağırlığını taşıdıkları için omur gövdeleri en büyük olan bölgedir.'],
 ['Atlas hangi omurdur?','C1','C2','C7','T1','Atlas kafatasını taşır ve oksipital kemikle eklemleşir. Altındaki C2 ise axistir.'],
 ['Axis hangi omurdur?','C2','C1','C3','C7','Axisin dens çıkıntısı atlasın içine uzanır; başın sağa sola dönüşü bu eksende olur.'],
 ['Omurilik hangi kemik kanalında korunur?','Vertebral kanal','Sakral kanal','İntervertebral foramen','Foramen transversarium','Üst üste gelen omur delikleri bu kanalı oluşturur. Spinal sinirler kanaldan intervertebral foramenlerle çıkar.'],
 ['İntervertebral diskler hangi yapılar arasında bulunur?','Komşu omur gövdeleri','Komşu diken çıkıntıları','Komşu eklem çıkıntıları','Komşu transvers çıkıntılar','Diskler omur gövdelerini birleştirir ve yükü paylaşır. Eklem çıkıntıları arasında ise faset eklemler vardır.'],
 ['Diskin dış fibröz kısmı hangisidir?','Annulus fibrosus','Nucleus pulposus','Ligamentum flavum','Kıkırdak son plak','Lifli halka, ortadaki jelimsi nucleus pulposusu çevreler ve yük altında dışa taşmasını sınırlar.'],
 ['Diskin merkezindeki yapı hangisidir?','Nucleus pulposus','Annulus fibrosus','Ligamentum flavum','Kıkırdak son plak','Su içeriği yüksek jelimsi bölümdür; basıncı çevresindeki annulus fibrosusa dağıtır.'],
 ['Sakrumun omurları erişkinde nasıl bir yapı oluşturur?','Birleşmiş kemik','Disklerle ayrılmış beş omur','Kıkırdakla bağlı iki parça','Serbest hareketli beş omur','Beş sakral omur birleşir. Böylece omurga ile pelvis arasında yük aktaran sağlam bir blok oluşur.'],
 ]},
 {region:'neuro',displayName:'Sinir sistemi temelleri',muscleKey:'biceps brachii',source:nerves,facts:[
 ['Merkezi sinir sisteminin temel bileşenleri hangileridir?','Beyin ve omurilik','Beyin ve kraniyal sinirler','Omurilik ve spinal sinirler','Spinal sinirler ve ganglionlar','Kraniyal sinirler, spinal sinirler ve ganglionlar periferik sinir sisteminde sayılır.'],
 ['Afferent liflerin temel yönü hangisidir?','Çevreden merkezi sinir sistemine','Merkezi sinir sisteminden kasa','Beyinden omuriliğe','Motor nörondan beze','Duyusal bilgi bu yönde taşınır. Merkezden çevreye giden motor lifler ise efferenttir.'],
 ['Efferent lifler motor bilgiyi hangi yönde taşır?','Merkezden hedef dokuya','Çevreden merkeze','Deriden dorsal köke','Kas iğciğinden omuriliğe','Hedef kas veya bez olabilir. Deriden ve kas iğciğinden gelen bilgi ise afferenttir.'],
 ['Spinal sinirin oluşumuna hangi kökler katılır?','Dorsal ve ventral kök','İki dorsal kök','İki ventral kök','Dorsal kök ve ön dal','Duyusal dorsal kök ile motor ventral kök birleşir. Bu yüzden spinal sinir karma bir sinirdir.'],
 ['Dorsal kök ağırlıklı olarak hangi lifleri taşır?','Duyusal lifler','Somatik motor lifler','Preganglionik otonom lifler','Duyusal ve motor liflerin karışımı','Motor lifler ventral kökten çıkar. Karışım, iki kök birleşip spinal siniri oluşturunca başlar.'],
 ['Ventral kökün temel işlevsel yönü hangisidir?','Motor çıkış','Duyusal giriş','Ağrı ve ısı girişi','Duyusal ve motor karışık iletim','Ventral kök efferent lifleri kaslara doğru taşır; duyu ise dorsal kökten girer.'],
 ['Bir periferik sinir tek bir spinal kökün doğrudan devamı mıdır?','Birden çok kökten lif içerebilir','Her sinir tek kökün devamıdır','Yalnız dorsal kök lifi içerir','Yalnız ventral kök lifi içerir','Pleksuslarda farklı köklerden gelen lifler yeniden dağılır. Örneğin n. musculocutaneus C5–C7 köklerinden lif alır.'],
 ['Dermatom hangi alanı ifade eder?','Bir spinal sinirle ilişkili deri alanı','Bir spinal sinirle ilişkili kas grubu','Bir periferik sinirin deri alanı','Bir kasın üzerindeki deri alanı','Aynı spinal sinirle çalışan kas grubuna miyotom denir. Periferik sinirin deri alanı dermatomla aynı değildir.'],
 ['Motor sinir ile tendon için doğru ayrım hangisidir?','Sinir sinyal taşır, tendon kuvvet iletir','Sinir kuvvet iletir, tendon sinyal taşır','İkisi de kasılma kuvvetini kemiğe iletir','İkisi de kasılma sinyalini kasa taşır','Sinir kesilirse kas kasılamaz. Tendon koparsa kas kasılır ama kuvvet kemiğe ulaşmaz.'],
 ['Periferik sinir ile sinir kökü için doğru yaklaşım hangisidir?','İlişkili fakat farklı anatomik düzeylerdir','Aynı yapının iki farklı adıdır','Kök, sinirin kasa giren son dalıdır','Aynı deri ve kas dağılımını gösterirler','Kök omuriliğe yakındır, periferik sinir daha distaldedir. Dağılımları farklı olduğu için muayenede ayırt edilebilirler.'],
 ]},
 {region:'hip',displayName:'Kalça eklemi temelleri',muscleKey:'gluteus medius',source:joints,facts:[
 ['Kalça ekleminin kemik bileşenleri hangileridir?','Femur başı ve acetabulum','Femur başı ve sakrum','Trochanter major ve ilium','Femur kondilleri ve tibia','Yuvarlak femur başı, kalça kemiğindeki çukur olan acetabuluma oturur. Trochanter major eklem dışında bir kas tutunma yeridir.'],
 ['Kalça hangi sinovyal eklem tipidir?','Küresel eklem','Menteşe eklem','Pivot eklem','Elipsoid eklem','Yuvarlak baş çukur içinde her yöne dönebilir; bu yüzden fleksiyon, abdüksiyon ve rotasyon bir arada görülür.'],
 ['Acetabular labrumun temel katkısı hangisidir?','Eklem yuvasını derinleştirmek','Femur başını beslemek','Kalçayı aktif olarak hareket ettirmek','Trochanter majoru ilium ile bağlamak','Acetabulumun kenarındaki fibrokartilaj halkadır; femur başını daha çok kavrayarak stabiliteyi artırır.'],
 ['Femur başı hangi kemiğin parçasıdır?','Femur','Tibia','Pelvis','İlium','Femurun proksimal ucudur ve kalça eklemine katılır. Distal uçtaki kondiller ise diz eklemine katılır.'],
 ['Acetabulum nerede bulunur?','Kalça kemiğinde','Femurun proksimal ucunda','Sakrumun ön yüzünde','Femurun distal ucunda','İlium, ischium ve pubis bu çukurda birleşir. Çukur femur başını kabul eder.'],
 ['Kalça abdüksiyonu hangi hareketi ifade eder?','Uyluğu orta hattan uzaklaştırma','Uyluğu orta hatta yaklaştırma','Uyluğu dışa döndürme','Uyluğu öne kaldırma','Başlıca kasları gluteus medius ve minimustur. Tek ayakta dururken pelvisin düşmesini de önlerler.'],
 ['Kalça addüksiyonu hangi hareketi ifade eder?','Uyluğu orta hatta yaklaştırma','Uyluğu orta hattan uzaklaştırma','Uyluğu içe döndürme','Uyluğu geriye götürme','Uyluğun iç tarafındaki kaslar yapar; çoğu n. obturatorius ile çalışır.'],
 ['Kalça fleksiyonu için doğru örnek hangisidir?','Uyluğu gövdeye yaklaştırma','Uyluğu geriye götürme','Uyluğu yana açma','Uyluğu içe döndürme','Merdiven çıkarken bacağı kaldırmak buna örnektir. İliacus ve psoas major temel kaslarındandır.'],
 ['Kalça ekstansiyonu için doğru örnek hangisidir?','Uyluğu geriye götürme','Uyluğu gövdeye yaklaştırma','Uyluğu yana açma','Uyluğu dışa döndürme','Sandalyeden kalkarken gluteus maximus ve hamstringler bu hareketi üretir.'],
 ['Eklem kıkırdağı ile labrum için doğru ayrım hangisidir?','Kıkırdak yüzeyi örter, labrum kenarı çevreler','Labrum yüzeyi örter, kıkırdak kenarı çevreler','İkisi aynı dokunun iç ve dış katmanıdır','İkisi de femuru pelvise bağlayan bağdır','Eklem kıkırdağı kemik uçlarını kaplar. Labrum ise acetabulumun kenarında fibrokartilaj bir halkadır.'],
 ]},
];
export const FOUNDATION_QUESTIONS=[...groups.flatMap(g=>g.facts.map((f,i)=>({id:`foundation:${g.region}:${i}`,region:g.region,displayName:g.displayName,muscleKey:g.muscleKey,prompt:f[0],answer:f[1],options:f.slice(1,5),explanation:f[5],source:g.region==='neuro'&&(i===0||i===8)?tissue:g.region==='hip'&&(i===3||i===4)?limb:g.source,topic:g.region==='hip'&&i>=5&&i<=8?'action' as const:g.region==='neuro'?'nerve' as const:'name' as const}))),...clinicalLearningQuestions,...SPINE_QUESTIONS];
