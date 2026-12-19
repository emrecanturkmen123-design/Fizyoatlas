import type {GoniometrySource} from './goniometry-data';
/** Spine measurements taken with a tape, a wall or inclinometers instead of a goniometer. Checked 19 December 2026. */
export interface SpineMeasure {
 id:string;joint:'neck'|'trunk';name:string;title:string;equipment:string;position:string;landmarks:string;steps:string;record:string;avoid:string;
 /** The caution is general practice advice, not taken from the linked pages. */
 general?:true;
 note?:string;expected?:string;reference?:keyof typeof REFERENCE;phases:readonly string[];sources:readonly GoniometrySource[];
}
/** MOBILITY study, healthy adults: 2.5th, 10th, 25th, 50th, 75th, 90th and 97.5th percentile for each age. */
export const REFERENCE_AGES=[25,35,45,55,65] as const;
export const REFERENCE={
 'lateral-fingertip':{unit:'cm',label:'Lateral spinal fleksiyon',rows:[[16.2,18.2,20.1,22.1,24.1,26.0,28.0],[14.7,16.7,18.5,20.6,22.6,24.4,26.5],[13.2,15.2,17.0,19.1,21.1,22.9,25.0],[11.6,13.7,15.5,17.5,19.6,21.4,23.4],[10.1,12.1,14.0,16.0,18.0,19.9,21.9]]},
 schober:{unit:'cm',label:'10 cm Schober artışı',rows:[[3.4,4.0,4.6,5.2,5.9,6.6,7.4],[3.3,3.9,4.4,5.1,5.8,6.4,7.2],[3.2,3.8,4.3,5.0,5.6,6.3,7.1],[3.1,3.6,4.2,4.8,5.5,6.2,7.0],[2.9,3.5,4.1,4.7,5.4,6.1,6.9]]},
 chest:{unit:'cm',label:'Göğüs ekspansiyonu (175 cm boy için)',rows:[[3.6,4.9,6.1,7.4,8.7,9.9,11.3],[3.3,4.6,5.8,7.1,8.5,9.6,11.0],[3.0,4.3,5.5,6.9,8.2,9.4,10.7],[2.7,4.1,5.2,6.6,7.9,9.1,10.4],[2.4,3.8,5.0,6.3,7.6,8.8,10.1]]},
 'neck-rotation':{unit:'°',label:'Oturarak boyun rotasyonu',rows:[[62,69,74,81,87,93,99],[59,65,71,77,84,89,96],[55,62,67,74,80,86,92],[52,58,64,70,77,82,89],[48,55,60,67,73,79,85]]},
} as const;
export function referenceRange(key:keyof typeof REFERENCE,age:number){
 const {rows,unit,label}=REFERENCE[key],row=rows[REFERENCE_AGES.indexOf(age as typeof REFERENCE_AGES[number])];
 return row&&{unit,label,low:row[0],median:row[3],high:row[6]};
}
export function compareWithReference(key:keyof typeof REFERENCE,age:number,value:number):'below'|'within'|'above'|undefined{
 const range=referenceRange(key,age);if(!range||!Number.isFinite(value)||value<0)return;
 return value<range.low?'below':value>range.high?'above':'within';
}
const psis='İki spina iliaca posterior superioru (SIPS) birleştiren çizginin ortası';
export const SPINE_MEASURES:readonly SpineMeasure[]=[
 {id:'wall',joint:'neck',name:'Duvar mesafesi',title:'Oksiput–duvar ve tragus–duvar mesafesi',equipment:'Cetvel veya mezura',position:'Ayakta; topuklar ve sırt duvara yaslı, çene her zamanki yüksekliğinde.',landmarks:'Oksiput veya tragus ile duvar arasındaki yatay mesafe.',steps:'Başını duvara değdirmek için en büyük çabayı göstermesini iste. Mesafeyi ölç ve tekrarla.',record:'İki denemenin iyisini, yani küçük olanı cm olarak yaz.',avoid:'Mesafeyi kapatmak için çeneyi yukarı kaldırması.',general:true,expected:'MOBILITY, 393 sağlıklı kişi, ortalama ± standart sapma: oksiput–duvar 0,2 ± 1,0 cm · tragus–duvar 11,2 ± 1,2 cm',note:'Büyüyen mesafe üst torakal kifozu ve öne taşınmış baş duruşunu düşündürür. Tragus başın yanında olduğu için sağlıklı kişide de sıfır olmaz.',phases:['Baş duvarda','Baş duvara değmiyor'],sources:['asas','mobility']},
 {id:'schober',joint:'trunk',name:'Modifiye Schober',title:'Modifiye Schober · 10 cm',equipment:'Mezura ve cilt kalemi',position:'Ayakta dik durur.',landmarks:psis+' ve 10 cm üstü.',steps:'İki işareti ayakta koy. Dizlerini bükmeden öne eğilebildiği kadar eğilsin. İşaretlerin arasını yeniden ölç.',record:'Artışı 0,1 cm duyarlıkla yaz: son mesafe − 10 cm. İki denemenin iyisini al.',avoid:'Dizlerin bükülmesi ve mezuranın ciltten ayrılması.',general:true,reference:'schober',note:'Klinikte sık kullanılan 5 cm sınırı her yaşa uymaz: MOBILITY çalışmasında sağlıklı kişilerin bir bölümü 5 cm’nin altındadır.',phases:['Başlangıç','Fleksiyon'],sources:['asas','mobility']},
 {id:'schober-15',joint:'trunk',name:'Schober · 15 cm',title:'Modifiye-modifiye Schober · 15 cm',equipment:'Mezura ve cilt kalemi',position:'Ayakta, ayaklar omuz genişliğinde.',landmarks:psis+' ve 15 cm üstü.',steps:'Önce dizler düz öne eğilir, ardından eller belde arkaya eğilir. Her iki uçta işaretlerin arasını ölç.',record:'Fleksiyon: son mesafe − 15 cm. Ekstansiyon: 15 cm − son mesafe.',avoid:'10 cm’lik yöntemin referans değerleriyle karşılaştırmak.',general:true,expected:'Okuduğumuz kaynaklar bu yöntem için normal aralık vermiyor. Kişiyi kendi önceki ölçümüyle karşılaştır.',note:'SIPS lumbosakral birleşime göre daha kolay palpe edilir. Aynı çalışmada ölçümcüler arası güvenirlik (ICC) fleksiyonda 0,75, ekstansiyonda 0,82 bulundu.',phases:['Başlangıç','Fleksiyon','Ekstansiyon'],sources:['tape']},
 {id:'lateral-fingertip',joint:'trunk',name:'Parmak ucu · yana eğilme',title:'Lateral spinal fleksiyon · parmak ucu',equipment:'Mezura',position:'Ayakta; topuklar ve sırt duvara yaslı, dizler düz.',landmarks:'Orta parmak ucu ile yer arasındaki mesafe.',steps:'Dik dururken mesafeyi ölç. Öne eğilmeden, dizlerini bükmeden ve topuğunu kaldırmadan yana eğilsin. Yeniden ölç.',record:'Farkı yaz: ilk mesafe − son mesafe. Her tarafta iki denemenin iyisini al; ASAS sağ ve solun ortalamasını raporlar.',avoid:'Öne eğilme, dizlerin bükülmesi ve topuğun kalkması.',reference:'lateral-fingertip',note:'Yalnız son mesafeyi yazma: kol boyu ve boy uzunluğu sonucu etkiler, fark bu etkiyi azaltır.',phases:['Başlangıç','Yana eğilme'],sources:['asas','mobility']},
 {id:'inclinometer',joint:'trunk',name:'Çift inklinometre',title:'Lomber hareket · çift inklinometre',equipment:'İki inklinometre ve cilt kalemi',position:'Ayakta, dizler düz. Arkasında dur.',landmarks:'Alt inklinometre S1, üst inklinometre T12 spinöz çıkıntısında.',steps:'İkisini dik duruşta sıfırla. Hareketin sonunda iki açıyı birlikte oku.',record:'Lomber hareket = T12 açısı − S1 açısı. S1 açısı pelvis ve kalçanın payını gösterir.',avoid:'İnklinometrenin ciltte kayması; hareket boyunca aynı baskıyla tut.',expected:'Rockhurst Üniversitesi: lomber fleksiyon, ekstansiyon ve lateral fleksiyon için 30–45°',note:'İşaretler bulunmadan ve tutuş alışkanlığı kazanılmadan sonuç çok değişir: bir çalışmada ölçümcüler arası ICC fleksiyonda 0,47–0,52 bulundu.',phases:['Başlangıç','Fleksiyon','Ekstansiyon'],sources:['rockhurst','tape']},
 {id:'chest',joint:'trunk',name:'Göğüs ekspansiyonu',title:'Göğüs ekspansiyonu',equipment:'Mezura',position:'Eller başın üstünde veya arkasında.',landmarks:'Önde 4. interkostal aralık düzeyi.',steps:'Tam nefes verdikten sonra ölç. Ardından derin nefes alsın ve yeniden ölç.',record:'Farkı yaz: en derin inspirasyon − tam ekspirasyon. İki denemenin iyisini al.',avoid:'Mezuranın kayması ve iki ölçümde farklı gerginlik.',general:true,reference:'chest',note:'Kostovertebral eklem hareketini gösterir; solunum kaslarının gücü de sonucu etkiler.',phases:['Ekspirasyon','İnspirasyon'],sources:['asas','mobility']},
];
export const spineMeasureVariant=(id:string)=>'omurga-'+id;
export const spineMeasure=(variant?:string)=>SPINE_MEASURES.find(m=>spineMeasureVariant(m.id)===variant);

export interface Calculation {prompt:string;answer:number;unit:string;how:string;tolerance:number}
const tr=(value:number)=>value.toLocaleString('tr-TR');
const one=(value:number)=>Math.round(value*10)/10;
/** A worked recording: two readings in, one result out. */
export function calculation(id:string,random:()=>number=Math.random):Calculation{
 const between=(low:number,high:number)=>one(low+random()*(high-low)),whole=(low:number,high:number)=>Math.round(low+random()*(high-low));
 if(id==='wall'){const a=between(1,4),b=one(a+(random()<.5?-1:1)*between(.3,.9));return {prompt:`Oksiput–duvar: 1. deneme ${tr(a)} cm, 2. deneme ${tr(b)} cm. Hangi değeri yazarsın?`,answer:Math.min(a,b),unit:'cm',how:'Küçük mesafe daha iyi sonuçtur.',tolerance:.05};}
 if(id==='schober'){const end=between(12.4,16.8);return {prompt:`Öne eğildiğinde işaretlerin arası ${tr(end)} cm. Sonuç kaç cm?`,answer:one(end-10),unit:'cm',how:`${tr(end)} − 10 = ${tr(one(end-10))} cm`,tolerance:.05};}
 if(id==='schober-15'){if(random()<.5){const end=between(19,22.5);return {prompt:`Fleksiyonda işaretlerin arası ${tr(end)} cm. Fleksiyon kaç cm?`,answer:one(end-15),unit:'cm',how:`${tr(end)} − 15 = ${tr(one(end-15))} cm`,tolerance:.05};}
  const end=between(11.8,13.9);return {prompt:`Ekstansiyonda işaretlerin arası ${tr(end)} cm. Ekstansiyon kaç cm?`,answer:one(15-end),unit:'cm',how:`15 − ${tr(end)} = ${tr(one(15-end))} cm. İşaretler ekstansiyonda yaklaşır.`,tolerance:.05};}
 if(id==='lateral-fingertip'){const start=between(58,70),end=one(start-between(9,24));return {prompt:`Parmak ucu–yer mesafesi dik dururken ${tr(start)} cm, yana eğilince ${tr(end)} cm. Sonuç kaç cm?`,answer:one(start-end),unit:'cm',how:`${tr(start)} − ${tr(end)} = ${tr(one(start-end))} cm`,tolerance:.05};}
 if(id==='inclinometer'){const lumbar=whole(25,48),s1=whole(20,55);return {prompt:`Fleksiyon sonunda T12 ${lumbar+s1}°, S1 ${s1}° gösteriyor. Lomber fleksiyon kaç derece?`,answer:lumbar,unit:'°',how:`${lumbar+s1} − ${s1} = ${lumbar}°. Kalan ${s1}° pelvis ve kalçadan gelir.`,tolerance:.5};}
 const out=between(82,98),gain=between(2.5,8.5);return {prompt:`Çevre tam ekspirasyonda ${tr(out)} cm, derin inspirasyonda ${tr(one(out+gain))} cm. Göğüs ekspansiyonu kaç cm?`,answer:gain,unit:'cm',how:`${tr(one(out+gain))} − ${tr(out)} = ${tr(gain)} cm`,tolerance:.05};
}
