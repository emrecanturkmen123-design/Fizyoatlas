/** Standing posture: side-view patterns, how to look at them and what the evidence says.
 * Own wording; every number comes from the source named next to it. */
export interface PostureType {id:string;name:string;/** Short words written on the drawing. */marks:readonly PostureMark[];sees:string;curves:string;check:string}
export interface PostureMark {at:'head'|'thoracic'|'lumbar'|'pelvis';text:string}

export const POSTURES:readonly PostureType[]=[
 {id:'reference',name:'Çekül referansı',marks:[],
  sees:'Çekül kulak yolundan ve omzun ortasından geçer. Kalça ekleminin biraz arkasında, diz ekseninin ve dış malleolün biraz önünde kalır.',
  curves:'Boyun ve bel öne, sırt arkaya doğru hafif kıvrımlıdır.',
  check:'Bu çizgi yalnız karşılaştırma içindir. Ağrısız kişilerin çoğu da çizgiye tam uymaz.'},
 {id:'kyphosis-lordosis',name:'Kifoz-lordoz',marks:[{at:'thoracic',text:'kifoz artmış'},{at:'lumbar',text:'lordoz artmış'},{at:'pelvis',text:'öne eğik'}],
  sees:'Sırt daha yuvarlak, bel çukuru daha derindir.',
  curves:'Torakal kifoz ve lomber lordoz artmıştır. Pelvis öne eğiktir.',
  check:'İki eğriye ayrı ayrı bak: Kifoz ve lordoz her zaman birlikte artmaz.'},
 {id:'flat-back',name:'Düz sırt',marks:[{at:'thoracic',text:'alt sırt düz'},{at:'lumbar',text:'lordoz azalmış'}],
  sees:'Bel çukuru silinmiş, sırtın alt kısmı düzleşmiştir.',
  curves:'Lomber lordoz ve alt torakal kifoz azalmıştır; üst sırt yuvarlak kalabilir. Pelvisin öne eğimi azalabilir.',
  check:'Öne ve arkaya eğilmede bel eğrisinin değişip değişmediğine bak.'},
 {id:'sway-back',name:'Sway-back',marks:[{at:'thoracic',text:'kifoz uzamış'},{at:'lumbar',text:'lordoz kısa'},{at:'pelvis',text:'öne kaymış'}],
  sees:'Pelvis ayakların önüne kayar, gövdenin üstü geride kalır.',
  curves:'Torakal kifoz bele doğru uzar, lomber lordoz kısalır. Pelvisin öne eğimi normal ya da azalmıştır.',
  check:'Kifoz-lordozdan ayırmak için pelvisin çekülün önüne kayıp kaymadığına bak.'},
 {id:'forward-head',name:'Baş önde',marks:[{at:'head',text:'baş önde'},{at:'thoracic',text:'üst sırt yuvarlak'}],
  sees:'Kulak yolu omzun önünde kalır.',
  curves:'Alt boyun öne eğilir, bakış yatay kalsın diye üst boyun arkaya açılır. Üst sırt da yuvarlaklaşabilir.',
  check:'Kişi doğal duruşundayken yandan bak. İzlemek için duvar mesafesini ölç.'},
];

export const POSTURE_SOURCES=[
 {label:'Barra-López 2024 · Çekül testi ve standart duruşun eleştirisi (kapsam derlemesi)',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC11492508/'},
 {label:'Czaprowski 2018 · Yandan duruş tipleri',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC5836359/'},
 {label:'Sugiyama 2024 · Fizyoterapistlerin yaşlılarda duruş sınıflamasındaki uyumu',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC10961762/'},
 {label:'Fedorak 2003 · Lordozu gözle değerlendirmenin güvenilirliği',url:'https://pubmed.ncbi.nlm.nih.gov/12923476/'},
 {label:'Swain 2020 · Omurga duruşu ve bel ağrısı (derlemelerin derlemesi)',url:'https://pubmed.ncbi.nlm.nih.gov/31451200/'},
 {label:'Mahmoud 2019 · Baş önde duruş ve boyun ağrısı',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC6942109/'},
 {label:'Tuñas-Maceiras 2026 · Kronik boyun ağrısı olan ve olmayanlarda baş duruşu',url:'https://pubmed.ncbi.nlm.nih.gov/41512711/'},
 {label:'Zappalá 2021 · Yaşa göre torakal kifoz',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC8268398/'},
 {label:'Slater 2019 · “Dik otur” öğüdünü yeniden düşünmek',url:'https://pubmed.ncbi.nlm.nih.gov/31366294/'},
 {label:'OpenStax Anatomy & Physiology 2e · Omurga eğrileri',url:'https://openstax.org/books/anatomy-and-physiology-2e/pages/7-3-the-vertebral-column'},
] as const;
