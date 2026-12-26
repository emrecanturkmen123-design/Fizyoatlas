import { useBackLayer } from './back-layers';
import { useEffect, useState, type ReactNode } from 'react';
import { Maximize2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { clinicalTestIllustrations } from './clinical-test-illustration-data';
import { Disclosure } from './disclosure';
import { SPECIAL_TEST_GROUPS } from './special-test-groups';
import { hasSpecialTestDrawing, SpecialTestDrawing, specialTestView } from './special-test-drawing';

type Props = { testId: string; title: string };

const stepTitles = ['Pozisyon', 'El yerleşimi', 'Manevra', 'Pozitiflik'] as const;

const clusterRule = 'Kişinin tanıdığı ağrının ortaya çıkması veya artması bu testi pozitif yapar. Küme için en az iki pozitif test gerekir.';

const testSteps: Record<string, readonly [string, string, string, string]> = {
  si_distraction: [
    'Kişi sırtüstü yatar.',
    'Avuçlar iki taraftaki spina iliaca anterior superiora (SIAS) yerleşir. Gösterilen varyantta kollar çaprazdır.',
    'İki tarafa aynı anda, arkaya ve dışa doğru basınç verilir.',
    clusterRule,
  ],
  si_thigh_thrust: [
    'Kişi sırtüstü yatar. Test edilen kalça 90° fleksiyonda, diz büküktür.',
    'Bir el dizin üzerine yerleşir. Diğer el karşı taraftaki SIAS’ı sabitler. Bazı tariflerde bu el sakrumun altındadır.',
    'Uyluk kemiği boyunca, masaya doğru basınç verilir.',
    clusterRule,
  ],
  si_compression: [
    'Kişi yan yatar.',
    'Avuç, üstte kalan iliak kreste yerleşir.',
    'Masaya doğru, aşağı basınç verilir.',
    clusterRule,
  ],
  si_sacral_thrust: [
    'Kişi yüzüstü yatar.',
    'Avuç sakrumun üzerine yerleşir.',
    'Sakruma arkadan öne, masaya doğru basınç verilir.',
    clusterRule,
  ],
  passive_lumbar_extension: [
    'Kişi yüzüstü yatar. İki diz de düzdür. Resim, hareketin son konumunu gösterir.',
    'Klinisyen iki bacağı ayak bileklerine yakın kavrar.',
    'Dizler düz kalırken iki bacak birlikte yaklaşık 30 cm kaldırılır ve hafifçe çekilir.',
    'Belde şiddetli ağrı, belirgin ağırlık veya bel ayrılacakmış hissi oluşur; bacaklar indirilince geçer.',
  ],
  lachman: [
    'Sırtüstü yatışta diz yaklaşık 20–30° fleksiyonda, kaslar gevşek.',
    'Bir el distal femuru sabitler. Diğer el proksimal tibiayı arkadan kavrar.',
    'Femur sabit kalırken tibia öne çekilir. Ok, tibianın hareket yönünü gösterir.',
    'Karşı tarafa göre artmış öne kayma veya yumuşak son his, ÖÇB yaralanması olasılığını destekler.',
  ],
  hawkins: [
    'Otururken omuz ve dirseği yaklaşık 90° fleksiyonda konumlandır.',
    'Bir elle dirseği destekle. Diğer elle distal önkolu tut.',
    'Önkolu aşağı yönlendirerek omuzda pasif iç rotasyon oluştur.',
    'Kişinin tanıdığı ön-yan omuz ağrısının ortaya çıkması subakromiyal ağrı olasılığını destekler.',
  ],
  spurling: [
    'Kişi oturur. Baş ve boyun, semptom tarafına kontrollü biçimde konumlandırılır.',
    'Klinisyen bir eliyle başı kontrol eder ve uygulamayı semptom yanıtına göre yönetir.',
    'Gösterilen varyantta hafif aksiyel kompresyon uygulanır.',
    'Kola yayılan tanıdık radiküler semptom pozitifliği destekler. Yalnız yerel boyun ağrısı yeterli değildir.',
  ],
  slr: [
    'Kişi sırtüstü yatar. Test edilen diz ekstansiyonda kalır.',
    'Klinisyen bacağı topuk veya distal bacaktan destekler.',
    'Diz bükülmeden kalça pasif fleksiyona getirilir. Semptomun yeri ve başladığı açı kaydedilir.',
    'Bacağa yayılan tanıdık semptom nöral mekanosensitivite ile uyumlu olabilir. Sadece arka uyluk gerilmesi farklı bir bulgudur.',
  ],
  thomas: [
    'Kişi sırtüstü, masanın kenarına yakın konumlanır.',
    'Karşı diz göğse doğru tutulur. Pelvisin konumu izlenir.',
    'Test edilen uyluk serbest bırakılır. Uyluk hizası ve diz fleksiyonu ayrı ayrı gözlenir.',
    'Pelvis kontrol altında iken uyluğun yükselmesi kalça ekstansiyon kısıtını düşündürür. Diz açısı ayrıca yorumlanır.',
  ],
  phalen: [
    'Kişi önkollarını kendisi için rahat bir konuma getirir.',
    'El sırtları birleştirilir ve her iki bilek fleksiyona getirilir.',
    'Bilekler bu konumda 60 saniyeye kadar tutulur. Tanıdık uyuşma veya karıncalanma izlenir.',
    'Median sinir duyu alanında tanıdık parestezi karpal tünel olasılığını destekleyebilir.',
  ],
  ankle_anterior: [
    'Ayak rahat ve hafif plantar fleksiyondadır.',
    'Bir el distal tibia ve fibulayı sabitler. Diğer el topuğu kavrar.',
    'Topuk öne çekilir. Karşı tarafla hareket miktarı ve son his karşılaştırılır.',
    'Artmış öne hareket veya yumuşak son his lateral bağ, özellikle ATFL, tutulumuyla uyumlu olabilir.',
  ],
  thompson: [
    'Yüzüstü yatışta ayak, masanın kenarından serbestçe sarkar.',
    'Klinisyenin elleri baldır kas kütlesine yerleşir.',
    'Baldır sıkılır. Yeşil ok, sağlam Aşil tendonu ile beklenen plantar fleksiyon yönünü gösterir.',
    'Baldır sıkıldığında plantar fleksiyonun gerçekleşmemesi Aşil tendonu rüptürü şüphesini destekler.',
  ],
};

/** The drawing of a test made from the 3D atlas. `overlay` lies exactly over it, for the numbered spots of a practice. */
export function TestFigure({ testId, title, step, overlay }: { testId: string; title: string; step?: number; overlay?: ReactNode }) {
  return <div className="clinical-test-illustration-art" data-study-overlay={!!overlay||undefined}>
    <SpecialTestDrawing testId={testId} title={title} step={step} />{overlay}
  </div>;
}

interface StepPlayer { step:number; playing:boolean; setStep:(step:number)=>void; setPlaying:(playing:boolean)=>void }
/** One player for the card and its enlarged view, so opening it keeps the step. */
function useStepPlayer():StepPlayer {
  const [step,setStep] = useState(0);
  const [playing,setPlaying] = useState(false);
  useEffect(()=>{
    if(!playing)return;
    const timer=window.setTimeout(()=>{
      if(step===stepTitles.length-1){setPlaying(false);return;}
      setStep(step+1);
    },3600);
    return ()=>window.clearTimeout(timer);
  },[playing,step]);
  return {step,playing,setStep,setPlaying};
}

function ClinicalSteps({ testId, title, steps, player }: { testId: string; title: string; steps: typeof testSteps[string]; player: StepPlayer }) {
  const {step,playing,setStep,setPlaying} = player;

  return <div className="clinical-animation">
    <TestFigure key={step} testId={testId} title={title} step={step}/>
    <div className="clinical-animation-steps" role="group" aria-label="İllüstrasyon adımları">
      {stepTitles.map((title,index)=><Button key={title} size="sm" variant={index===step?'default':'outline'}
        aria-pressed={index===step} onClick={()=>{setPlaying(false);setStep(index);}}>{title}</Button>)}
    </div>
    <p role="status"><strong>{stepTitles[step]}</strong> · {steps[step]}</p>
    <Button size="sm" variant="outline" onClick={()=>{
      if(playing){setPlaying(false);return;}
      if(step===stepTitles.length-1)setStep(0);
      setPlaying(true);
    }}>{playing?'Duraklat':'Adımları oynat'}</Button>
  </div>;
}

export default function ClinicalTestIllustration({ testId: cardId, title: cardTitle }: Props) {
  const group = SPECIAL_TEST_GROUPS[cardId];
  const [memberId, setMemberId] = useState('');
  const [enlarged, setEnlarged] = useState(false);
  useBackLayer(enlarged, () => setEnlarged(false));
  const member = group?.find(item => item.id === memberId) ?? group?.[0];
  const testId = member?.id ?? cardId;
  const title = member ? `${cardTitle}: ${member.name}` : cardTitle;
  const player = useStepPlayer();
  const {setStep,setPlaying} = player;
  useEffect(()=>{setStep(0);setPlaying(false);},[testId,setStep,setPlaying]);
  const illustration = clinicalTestIllustrations[testId];
  if (!hasSpecialTestDrawing(testId)) return null;
  const view = specialTestView(testId);
  const picker = group && <div className="clinical-test-group" role="group" aria-label="Kümedeki testler">
    {group.map((item, index) => <Button key={item.id} size="sm" variant={item === member ? 'default' : 'outline'}
      aria-pressed={item === member} onClick={() => setMemberId(item.id)}>{index + 1}. {item.name}</Button>)}
  </div>;

  return (
    <Dialog open={enlarged} onOpenChange={setEnlarged}>
      <figure className="clinical-test-illustration" data-test-illustration={testId}>
        <div className="clinical-test-illustration-header">
          <div className="clinical-test-illustration-view">{view}</div>
          <DialogTrigger render={<Button variant="ghost" size="sm" aria-label="İllüstrasyonu büyüt" />}>
            <Maximize2 size={14} /> Büyüt
          </DialogTrigger>
        </div>
        {picker}
        {testSteps[testId]?<ClinicalSteps testId={testId} title={title} steps={testSteps[testId]} player={player}/>:<TestFigure testId={testId} title={title} />}
        {!testSteps[testId]&&<figcaption>{illustration.caption}</figcaption>}
        {testSteps[testId]&&illustration&&<div className="special-test-scheme"><Disclosure title="Tek bakışta"><TestFigure testId={testId} title={title}/><p>{illustration.caption}</p></Disclosure></div>}
      </figure>
      <DialogContent className="clinical-test-illustration-dialog" showCloseButton={false}>
        <DialogClose render={<Button className="clinical-test-illustration-close" variant="ghost" size="icon-sm" aria-label="Kapat" />}>
          <X size={19} />
        </DialogClose>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{view}</DialogDescription>
        {picker}
        {testSteps[testId]?<ClinicalSteps testId={testId} title={title} steps={testSteps[testId]} player={player}/>:<TestFigure testId={testId} title={title} />}
        {!testSteps[testId]&&<p>{illustration.caption}</p>}
      </DialogContent>
    </Dialog>
  );
}
