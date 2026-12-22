import {useId,useState} from 'react';
import {Button} from '@/components/ui/button';
import {ClinicalLink} from './clinical-navigation';
import {ClinicalStudyPanel,StudySplit} from './clinical-study-layout';
import {Disclosure} from './disclosure';
import {POSTURES,POSTURE_SOURCES} from './posture-data';
import {PostureFigure} from './posture-figure';

export default function PostureStudy(){
 const id=useId(),[index,setIndex]=useState(0),posture=POSTURES[index];
 return <ClinicalStudyPanel title="Postür">
  <p className="berg-intro">Ayakta duruşa yandan bakmayı öğren. Duruşu tarif etmek muayenenin parçasıdır; tek başına tanı koydurmaz.</p>
  <StudySplit visual={<figure className="clinical-study-diagram">
   <PostureFigure id={posture.id}/>
   <figcaption aria-live="polite">{index+1}/{POSTURES.length} · {posture.name} · Sarı boyun, mavi sırt, bordo bel omurları · Eğriler belirginleştirildi</figcaption>
   <div className="clinical-study-actions">
    <Button variant="outline" disabled={index===0} onClick={()=>setIndex(index-1)}>Önceki duruş</Button>
    <Button variant="outline" disabled={index===POSTURES.length-1} onClick={()=>setIndex(index+1)}>Sonraki duruş</Button>
   </div>
  </figure>}>
   <label className="berg-select" htmlFor={id}>Duruş<select id={id} value={index} onChange={event=>setIndex(Number(event.target.value))}>{POSTURES.map((x,i)=><option key={x.id} value={i}>{x.name}</option>)}</select></label>
   <dl className="clinical-study-facts">
    <div><dt>Ne görürsün?</dt><dd>{posture.sees}</dd></div>
    <div><dt>Eğriler ve pelvis</dt><dd>{posture.curves}</dd></div>
    <div><dt>Dikkat</dt><dd>{posture.check}</dd></div>
   </dl>
   <Disclosure title="Duruşa nasıl bakılır?"><ol className="berg-list">
    <li>Kişi çıplak ayakla, her zamanki gibi dursun. “Dik dur” deme; doğal duruşu görmek istiyorsun.</li>
    <li><strong>Yandan:</strong> Çekülü dış malleolün biraz önünden başlat. Baş, omuz, kalça ve dizin çizgiye göre yerini yaz.</li>
    <li><strong>Arkadan ve önden:</strong> Omuzların, kürek kemiklerinin, pelvisin ve dizlerin iki yanını karşılaştır.</li>
    <li><strong>Öne eğilme:</strong> Sırtın iki yanı aynı yükseklikte değilse skolyoz açısından ayrıntılı değerlendirme gerekir.</li>
    <li>Gördüğünü tarif et (“baş omzun önünde” gibi), sonra hareketi, kuvveti ve yakınmayı ayrıca değerlendir.</li>
   </ol></Disclosure>
   <Disclosure title="Omurga eğrileri"><ul className="berg-list">
    <li><strong>Birincil eğriler:</strong> Torakal ve sakral eğri doğumdan önce de vardır; açıklığı öne bakar.</li>
    <li><strong>İkincil eğriler:</strong> Servikal eğri baş tutulurken, lomber eğri ayakta durup yürürken gelişir; açıklığı arkaya bakar.</li>
    <li><strong>Kifoz yaşla artar.</strong> 7633 sağlıklı yetişkini içeren derlemede bildirilen kifoz değerlerinin %65’i, sınır sayılan 40 derecenin üstündeydi. Bu yüzden 40 dereceyi tek başına hastalık sınırı sayma.</li>
   </ul></Disclosure>
   <Disclosure title="Çekül testi ne kadar güvenilir?"><ul className="berg-list">
    <li>Standart duruş 19. yüzyıldan kalma bir modeldir. 2024 derlemesi, sağlıklı kişilerin doğal duruşunun bu modele uymadığını ve yanlış “bozukluk” sonucunun özellikle yaşlılarda artabileceğini söyler.</li>
    <li>Sağlıklı 88 kişinin incelendiği çalışmada %66’sında baş öndeydi.</li>
    <li>28 klinisyen fotoğraftan lordozu değerlendirdiğinde kişiler arası uyum zayıftı (kappa 0,16). Aynı kişinin gelişimini izlerken aynı değerlendirici, aynı yöntemle ölçsün.</li>
   </ul></Disclosure>
   <Disclosure title="Duruş ağrının nedeni mi?"><ul className="berg-list">
    <li><strong>Bel:</strong> 41 derlemeyi inceleyen çalışma, duruş ile bel ağrısı arasında neden-sonuç konusunda görüş birliği bulmadı.</li>
    <li><strong>Boyun:</strong> 2019 derlemesinde boyun ağrılı yetişkinlerde baş daha öndeydi, ergenlerde bu ilişki görülmedi. 92 kişilik 2026 çalışması kronik boyun ağrısıyla ilişki bulmadı.</li>
    <li>Birlikte görülmeleri, birinin ötekine yol açtığını göstermez. Hastaya “duruşun bozuk, o yüzden ağrıyor” deme; rahat olduğu farklı duruşları denemesini ve hareket etmesini konuş.</li>
   </ul></Disclosure>
   <h4>İlgili konular</h4>
   <div className="clinical-study-actions">
    <ClinicalLink route={{lesson:'measures',compare:'omurga-wall'}}>Duvar mesafesini ölç</ClinicalLink>
    <ClinicalLink route={{lesson:'spine'}}>Omurgayı modelde gör</ClinicalLink>
    <ClinicalLink route={{lesson:'breathing'}}>Solunum konusu</ClinicalLink>
   </div>
   <Disclosure title="Kaynaklar"><ul>{POSTURE_SOURCES.map(source=><li key={source.url}><a className="source-link" href={source.url} target="_blank" rel="noreferrer">{source.label}</a></li>)}</ul></Disclosure>
  </StudySplit>
 </ClinicalStudyPanel>;
}
