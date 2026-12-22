/**
 * Berg Balance Scale. The official wording is reprinted with K. Berg's permission in the linked forms, so it is not
 * copied here: tasks and full-score criteria are summarised in our own words and the 0–3 steps stay in the form.
 * Sources read 22 December 2026.
 */
export interface BergItem {
 id:string;name:string;task:string;
 /** What earns 4 points. */
 full:string;
 /** The measured limit, as written on the figure. */
 mark?:string;
 note:string;
}
export const BERG_MAX=56;
export const BERG_ITEMS:readonly BergItem[]=[
 {id:'stand-up',name:'Oturmadan kalkma',task:'Kolçaklı sandalyeden ayağa kalkar.',full:'Ellerinden destek almadan kalkar ve yardımsız dengesini bulur.',note:'Önce ellerini kullanmadan denemesini iste.'},
 {id:'stand',name:'Desteksiz ayakta durma',task:'Hiçbir yere tutunmadan ayakta bekler.',full:'2 dakika güvenle durur.',mark:'2 dakika',note:'2 dakika durabildiyse 3. maddeyi uygulama; oturmaya da tam puan yaz.'},
 {id:'sit',name:'Desteksiz oturma',task:'Sırtını yaslamadan, kolları kavuşuk, ayakları yerde oturur.',full:'2 dakika güvenle oturur.',mark:'2 dakika',note:'Oturma dengesini ölçen tek madde budur.'},
 {id:'sit-down',name:'Ayaktan oturma',task:'Ayakta dururken arkasındaki sandalyeye oturur.',full:'Ellerini çok az kullanarak, kontrollü oturur.',note:'Bacaklarını sandalyeye dayayarak inerse ya da kendini bırakırsa puan düşer.'},
 {id:'transfer',name:'Transfer',task:'Birbirine yaklaşık 90° duran iki oturağın birinden ötekine geçer, sonra geri döner.',full:'İki yönde de ellerini çok az kullanarak güvenle geçer.',mark:'yaklaşık 90°',note:'Oturaklardan biri kolçaklı, öteki kolçaksız olur.'},
 {id:'eyes-closed',name:'Gözler kapalı durma',task:'Ayakta gözlerini kapatır ve kıpırdamadan durur.',full:'10 saniye güvenle durur.',mark:'10 saniye',note:'Çok salınırsa yanında gözetim gerekir; bu puanı düşürür.'},
 {id:'feet-together',name:'Ayaklar bitişik durma',task:'Ayaklarını birleştirir ve tutunmadan durur.',full:'Ayaklarını kendi birleştirir, 1 dakika güvenle durur.',mark:'1 dakika',note:'Yapısı izin vermiyorsa ayaklarını olabildiğince yaklaştırsın.'},
 {id:'reach',name:'Ayakta öne uzanma',task:'Kollarını 90° kaldırır ve dengesini bozmadan öne uzanır. Parmak ucunun ilerlediği mesafeyi ölç.',full:'25 cm öteye güvenle uzanır.',mark:'25 cm',note:'Olabiliyorsa iki kolunu birlikte uzatsın; böylece gövdesi dönmez.'},
 {id:'pick-up',name:'Yerden nesne alma',task:'Ayaklarının hemen önündeki ayakkabıyı ya da terliği yerden alır.',full:'Güvenle ve kolayca alır.',note:'Daha alçak ya da yüksek bir nesne kullanma; eğilme miktarı değişir.'},
 {id:'look-behind',name:'Omuz üzerinden geriye bakma',task:'Ayakta, önce sol sonra sağ omzunun üzerinden tam arkasına bakar.',full:'İki yöne de bakar ve ağırlığını iyi aktarır.',note:'Karşısında dur; gövde dönüşünü ve ağırlık aktarımını izle.'},
 {id:'turn',name:'360° dönme',task:'Tam bir tur döner, durur, sonra öteki yöne bir tur daha döner.',full:'Her iki yönde turu en çok 4 saniyede güvenle bitirir.',mark:'4 saniye',note:'Her turun süresini ayrı ölç.'},
 {id:'step',name:'Basamağa sırayla dokunma',task:'Tutunmadan, ayaklarını sırayla basamağa koyar. Her ayak dört kez dokunur.',full:'8 dokunuşu 20 saniye içinde yardımsız bitirir.',mark:'20 saniyede 8',note:'Basamak yaklaşık 20–23 cm yüksek olmalı. Yakınında dur.'},
 {id:'tandem',name:'Bir ayak önde durma',task:'Bir ayağını ötekinin tam önüne koyar ve durur.',full:'Ayağını kendi yerleştirir, 30 saniye durur.',mark:'30 saniye',note:'Önce göster. Tam önüne koyamıyorsa ayağını daha ileri alarak dener; bu daha düşük puandır.'},
 {id:'one-leg',name:'Tek ayak üzerinde durma',task:'Tutunmadan, tek ayağının üzerinde durabildiği kadar durur.',full:'Bacağını kendi kaldırır, 10 saniyeden uzun durur.',mark:'10 saniye',note:'Tek taraf etkilenmişse etkilenen bacağının üzerinde durması önerilir.'},
];

/** Points of change needed for 95% confidence that it is real, by first score (Donoghue 2009). */
export const BERG_CHANGE=[{from:0,to:24,points:5},{from:25,to:34,points:7},{from:35,to:44,points:5},{from:45,to:56,points:4}] as const;
const score=(value:number)=>Number.isInteger(value)&&value>=0&&value<=BERG_MAX;
export function bergChange(first:number,second:number){
 if(!score(first)||!score(second))return;
 const {points}=BERG_CHANGE.find(band=>first<=band.to)!,change=second-first;
 return {points,change,real:Math.abs(change)>=points};
}

export const BERG_SOURCES=[
 {label:'Resmî form ve uygulama rehberi · ANPT (İngilizce)',url:'https://www.sralab.org/sites/default/files/2024-03/core-measure-berg-balance-scale-%28bbs%29_final-2019.pdf'},
 {label:'Ölçeğin özeti ve ölçüm özellikleri · RehabMeasures',url:'https://www.sralab.org/rehabilitation-measures/berg-balance-scale'},
 {label:'Ölçeğin geçerliği · Berg ve ark., 1992',url:'https://pubmed.ncbi.nlm.nih.gov/1468055/'},
 {label:'Türkçe sürüm · Şahin ve ark., 2008',url:'https://pubmed.ncbi.nlm.nih.gov/18489806/'},
 {label:'Düşmeyi öngörme · Muir ve ark., 2008',url:'https://pubmed.ncbi.nlm.nih.gov/18218822/'},
 {label:'Düşme riski derlemesi · Lima ve ark., 2018',url:'https://pubmed.ncbi.nlm.nih.gov/29945726/'},
 {label:'Gerçek değişim sınırı · Donoghue ve Stokes, 2009',url:'https://pubmed.ncbi.nlm.nih.gov/19363567/'},
 {label:'Güvenirlik derlemesi · Downs ve ark., 2013',url:'https://pubmed.ncbi.nlm.nih.gov/23663794/'},
] as const;
