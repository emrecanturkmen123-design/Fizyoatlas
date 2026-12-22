const kh='https://www.kenhub.com/en/library/anatomy/';
const uams='https://medicine.uams.edu/neurobiology/education/medical-school-courses/human-structure-module/anatomy-tables/muscle-tables/muscles-of-the-head-and-neck/';
const temporoparietal='https://www.elsevier.com/resources/anatomy/muscular-system/muscles-of-head/temporoparietalis-muscle/20233';
const VII='N. facialis (VII)',V3='N. mandibularis (V3)';
// Paraphrased from the listed pages; checked 22 December 2026.
export const FACE_MUSCLES=[
 {key:'occipitofrontalis',name:'M. occipitofrontalis',tr:'Alın ve ense saçlı deri kası · mimik',origin:'Venter frontalis: kaş derisi ve komşu mimik kaslarının lifleri. Venter occipitalis: oksipital kemiğin linea nuchalis superioru.',insertion:'Her iki karın: galea aponeurotica (epikraniyal aponevroz).',nerve:VII+' · alın: rr. temporales; ense: n. auricularis posterior',action:'Venter frontalis kaşları kaldırır ve alında yatay çizgiler oluşturur; venter occipitalis saçlı deriyi geriye çeker.',source:kh+'occipitofrontalis-muscle',additionalSource:uams},
 {key:'temporoparietalis',name:'M. temporoparietalis',tr:'Şakak-saçlı deri kası · mimik',origin:'Kulak kepçesinin üstündeki temporal fasya.',insertion:'Galea aponeurotica (epikraniyal aponevroz).',nerve:VII+' · rr. temporales',action:'Saçlı deriyi gerer.',source:temporoparietal},
 {key:'orbicularis oculi',name:'M. orbicularis oculi',tr:'Göz çevresi kası · mimik',origin:'Orbitanın medial kenarı ve medial palpebral bağ.',insertion:'Orbital bölüm: göz çevresi ve kaş derisi. Palpebral bölüm: göz kapaklarının lateral birleşim yeri.',nerve:VII+' · rr. temporales ve rr. zygomatici',action:'Gözü kapatır: palpebral bölüm yumuşak, orbital bölüm sıkı kapama yapar. Gözyaşının akışına yardım eder.',source:kh+'orbicularis-oculi',additionalSource:uams},
 {key:'corrugator supercilii',name:'M. corrugator supercilii',tr:'Kaş çatma kası · mimik',origin:'Frontal kemikte arcus superciliarisin medial ucu.',insertion:'Kaş derisi.',nerve:VII+' · rr. temporales',action:'Kaşları içe ve aşağı çeker; kaşların arasında dikey çizgiler oluşturur.',source:kh+'corrugator-supercilii-muscle',additionalSource:uams},
 {key:'procerus',name:'M. procerus',tr:'Burun kökü kası · mimik',origin:'Burun kemiği ve komşu lateral burun kıkırdağı.',insertion:'Kaşların arasındaki alın derisi (glabella).',nerve:VII+' · rr. temporales',action:'Kaşların iç ucunu aşağı çeker ve glabella derisini kırıştırır.',source:kh+'procerus-muscle',additionalSource:uams},
 {key:'nasalis',name:'M. nasalis',tr:'Burun kası · mimik',origin:'Maksillada kesici ve köpek dişlerinin üstündeki bölge.',insertion:'Transvers bölüm: burun sırtındaki aponevroz. Alar bölüm: burun kanadı.',nerve:VII+' · rr. buccales',action:'Transvers bölüm burun deliğini daraltır; alar bölüm genişletir.',source:kh+'nasalis-muscle',additionalSource:uams},
 {key:'depressor septi nasi',name:'M. depressor septi nasi',tr:'Burun septumunu indiren kas · mimik',origin:'Maksillada kesici dişlerin üstü, orta hatta yakın.',insertion:'Burun septumu.',nerve:VII+' · rr. buccales',action:'Burun septumunu aşağı çeker; burun deliğinin genişlemesine yardım eder.',source:uams},
 {key:'levator labii superioris',name:'M. levator labii superioris',tr:'Üst dudağı kaldıran kas · mimik',origin:'Orbitanın alt kenarı: maksilla ve komşu zigomatik kemik.',insertion:'Üst dudak.',nerve:VII+' · rr. zygomatici ve rr. buccales',action:'Üst dudağı kaldırır.',source:kh+'levator-labii-superioris-muscle',additionalSource:uams},
 {key:'levator labii superioris alaeque nasi',name:'M. levator labii superioris alaeque nasi',tr:'Üst dudak ve burun kanadını kaldıran kas · mimik',origin:'Maksillanın frontal çıkıntısı.',insertion:'Burun kanadı ve üst dudak.',nerve:VII+' · rr. buccales',action:'Üst dudağı kaldırır ve burun deliğini genişletir.',source:uams},
 {key:'levator anguli oris',name:'M. levator anguli oris',tr:'Ağız köşesini kaldıran kas · mimik',origin:'Maksillada fossa canina.',insertion:'Ağız köşesi (modiolus).',nerve:VII+' · rr. zygomatici ve rr. buccales',action:'Ağız köşesini kaldırır.',source:kh+'levator-anguli-oris-muscle',additionalSource:uams},
 {key:'zygomaticus major',name:'M. zygomaticus major',tr:'Büyük zigomatik kas · mimik',origin:'Zigomatik kemiğin lateral yüzü.',insertion:'Ağız köşesi (modiolus).',nerve:VII+' · rr. zygomatici ve rr. buccales',action:'Ağız köşesini yukarı ve dışa çeker.',source:kh+'zygomaticus-major-muscle',additionalSource:uams},
 {key:'zygomaticus minor',name:'M. zygomaticus minor',tr:'Küçük zigomatik kas · mimik',origin:'Zigomatik kemiğin ön-alt yüzü, büyük zigomatiğin önü.',insertion:'Üst dudak.',nerve:VII+' · rr. zygomatici ve rr. buccales',action:'Üst dudağı kaldırır.',source:kh+'zygomaticus-minor-muscle',additionalSource:uams},
 {key:'risorius',name:'M. risorius',tr:'Ağız köşesini yana çeken kas · mimik',origin:'Yanakta parotis ve masseter üzerindeki fasya.',insertion:'Ağız köşesi (modiolus).',nerve:VII+' · rr. buccales',action:'Ağız köşesini dışa çeker.',source:kh+'risorius-muscle',additionalSource:uams},
 {key:'orbicularis oris',name:'M. orbicularis oris',tr:'Ağız çevresi kası · mimik',origin:'Dudak çevresindeki deri ve fasya; ağız köşesi (modiolus).',insertion:'Dudakların derisi ve mukozası.',nerve:VII+' · rr. buccales ve r. marginalis mandibulae',action:'Dudakları kapatır, büzer ve öne uzatır.',source:kh+'orbicularis-oris-muscle',additionalSource:uams},
 {key:'depressor anguli oris',name:'M. depressor anguli oris',tr:'Ağız köşesini indiren kas · mimik',origin:'Mandibulada linea obliqua.',insertion:'Ağız köşesi (modiolus).',nerve:VII+' · r. marginalis mandibulae ve rr. buccales',action:'Ağız köşesini aşağı çeker.',source:kh+'depressor-anguli-oris-muscle',additionalSource:uams},
 {key:'depressor labii inferioris',name:'M. depressor labii inferioris',tr:'Alt dudağı indiren kas · mimik',origin:'Mandibulanın ön yüzü; linea obliquanın ön bölümü.',insertion:'Alt dudak.',nerve:VII+' · r. marginalis mandibulae',action:'Alt dudağı aşağı çeker.',source:uams,additionalSource:kh+'depressor-labii-inferioris-muscle'},
 {key:'mentalis',name:'M. mentalis',tr:'Çene ucu kası · mimik',origin:'Mandibulanın ön yüzünde kesici dişlerin altındaki çukur (fossa incisiva).',insertion:'Çene derisi.',nerve:VII+' · r. marginalis mandibulae',action:'Çene derisini kaldırır; alt dudağı yukarı ve öne iter.',source:kh+'mentalis-muscle',additionalSource:uams},
 {key:'masseter',name:'M. masseter',tr:'Masseter · çiğneme kası',origin:'Arcus zygomaticus ve zigomatik kemik.',insertion:'Mandibula ramusunun lateral yüzü ve angulus mandibulae.',nerve:V3+' · n. massetericus',action:'Mandibulayı kaldırarak ağzı kapatır; yüzeyel lifler mandibulayı öne çekmeye yardım eder.',source:kh+'masseter-muscle',additionalSource:uams},
 {key:'temporalis',name:'M. temporalis',tr:'Şakak kası · çiğneme kası',origin:'Fossa temporalis ve temporal fasya.',insertion:'Mandibulanın processus coronoideusu ve ramusun ön kenarı.',nerve:V3+' · nn. temporales profundi',action:'Mandibulayı kaldırarak ağzı kapatır; arka lifler mandibulayı geriye çeker.',source:kh+'temporalis-muscle',additionalSource:uams},
 {key:'medial pterygoid',name:'M. pterygoideus medialis',tr:'İç pterygoid · çiğneme kası',origin:'Lamina lateralis processus pterygoideinin medial yüzü, palatin kemiğin piramidal çıkıntısı ve tuber maxillae.',insertion:'Mandibula ramusunun medial yüzü ve angulus mandibulae.',nerve:V3+' · n. pterygoideus medialis',action:'Mandibulayı kaldırır ve öne çeker; tek taraflı kasılma mandibulayı karşı tarafa kaydırır.',source:kh+'medial-pterygoid-muscle',additionalSource:uams},
 {key:'lateral pterygoid',name:'M. pterygoideus lateralis',tr:'Dış pterygoid · çiğneme kası',origin:'Üst baş: sfenoid kemiğin büyük kanadı. Alt baş: lamina lateralis processus pterygoideinin lateral yüzü.',insertion:'Üst baş: çene ekleminin kapsülü ve diski. Alt baş: mandibula boynundaki fovea pterygoidea.',nerve:V3+' · n. pterygoideus lateralis',action:'İki taraflı kasılma mandibulayı öne çeker ve ağzın açılmasına yardım eder; tek taraflı kasılma mandibulayı karşı tarafa kaydırır.',source:kh+'lateral-pterygoid-muscle',additionalSource:uams},
];
/** The foot has four single muscles; the hand set is "dorsal interossei". */
export const FOOT_INTEROSSEI=[
 {key:'dorsal interosseous',name:'Mm. interossei dorsales pedis',tr:'Ayağın dorsal interosseöz kasları · ayak sırtı',origin:'I–V metatarsların birbirine bakan komşu yüzleri; her kas iki metatarstan başlar.',insertion:'Proksimal falanks tabanları ve ekstansör genişleme: 1. kas II. parmağın medial tarafı; 2–4. kaslar II–IV. parmakların lateral tarafı.',nerve:'N. plantaris lateralis · S2–S3',action:'II–IV ayak parmaklarını II. parmak ekseninden uzaklaştırır; MTP fleksiyonu ve IP ekstansiyonuna yardım.',source:kh+'dorsal-interossei-muscles-of-the-foot',additionalSource:uams.replace('head-and-neck','lower-limb')},
];
export const FACIAL_MUSCLES=FACE_MUSCLES.filter(m=>m.nerve.startsWith(VII)).map(m=>m.key);
export const CHEWING_MUSCLES=FACE_MUSCLES.filter(m=>m.nerve.startsWith(V3)).map(m=>m.key);
/** They start and end in skin, fascia or aponeurosis, so no bone marker is drawn. */
export const NO_BONE_ATTACHMENT=['temporoparietalis','risorius','orbicularis oris'];
export const FACE_ROOTS:Record<string,string>={
 ...Object.fromEntries(FACIAL_MUSCLES.map(k=>[k,'Kraniyal sinir VII · spinal kök aralığı verilmez.'])),
 ...Object.fromEntries(CHEWING_MUSCLES.map(k=>[k,'Kraniyal sinir V, mandibular dal · spinal kök aralığı verilmez.'])),
 'dorsal interosseous':'S2–S3',
};
export const FACE_NOTES:Record<string,string>={
 occipitofrontalis:'Modelde iki karın vardır; aradaki galea aponeurotica gösterilmez, bu yüzden kafatası açık görünür. UAMS frontal karnın origosunu galea, insertiosunu kaş derisi olarak verir.',
 temporoparietalis:'Kemik tutunması yoktur. Kulak kepçesi kasları bu modelde bulunmaz.',
 'orbicularis oculi':'Modelde orbital ve palpebral bölüm vardır; gözyaşı kesesiyle ilişkili derin lifler ayrı gösterilmez.',
 'corrugator supercilii':'Frontal karnın ve orbicularis oculinin derinindedir.',
 procerus:'Kenhub alt zigomatik ve bukkal dalların katkısını da verir.',
 'levator labii superioris':'UAMS yalnız bukkal dalları verir.',
 'levator anguli oris':'Levator labii superiorisin derinindedir. UAMS yalnız bukkal dalları verir.',
 'zygomaticus minor':'UAMS yalnız bukkal dalları verir.',
 risorius:'Kemikten başlamaz; fasyadan deriye uzanır.',
 'orbicularis oris':'Kemik tutunması yoktur; lifleri komşu mimik kaslarıyla karışır. Yanak kası buccinator bu modelde bulunmaz.',
 'depressor labii inferioris':'Kenhub sinir dalını sayfa içinde farklı verir; burada UAMS tablosundaki marjinal mandibular dal kullanılır.',
 mentalis:'Origo dişlerin altındadır; lifler çene derisine doğru aşağı iner.',
 masseter:'Modelde yüzeyel ve derin bölüm ayrıdır; kart ikisini birlikte işaretler.',
 temporalis:'Alt bölümü arcus zygomaticusun derininden geçer.',
 'medial pterygoid':'Mandibulanın iç yüzündedir; görmek için kemiği gizlemek gerekir.',
 'lateral pterygoid':'Modelde üst ve alt baş ayrıdır; kart ikisini birlikte işaretler. Mandibula ramusunun derinindedir.',
 'dorsal interosseous':'Dört kas vardır; II. parmağın iki yanına da tutunur. V. parmağa giden dorsal interosseöz yoktur.',
};
