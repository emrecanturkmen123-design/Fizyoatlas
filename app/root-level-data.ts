// Movements that a clinical root screen looks at besides the ISNCSCI key movement.
// The key muscles stay in `myotome-muscles.ts`; nothing here is a key muscle of the same level.

const NBK = 'https://www.ncbi.nlm.nih.gov/books/';
export type AlsoChecked = { move: string; muscles: string; keys: readonly string[] };

export const ALSO_CHECKED: Record<string, readonly AlsoChecked[]> = {
  C5: [{ move: 'Omuz abdüksiyonu', muscles: 'M. deltoideus', keys: ['deltoid'] }],
  C6: [{ move: 'Dirsek fleksiyonu', muscles: 'M. biceps brachii', keys: ['biceps brachii'] }],
  C7: [{ move: 'El bileği fleksiyonu', muscles: 'M. flexor carpi radialis', keys: ['flexor carpi radialis'] }],
  C8: [{ move: 'Parmak fleksiyonu', muscles: 'M. flexor digitorum superficialis', keys: ['flexor digitorum superficialis'] }],
  T1: [{ move: 'Parmakları açma', muscles: 'Mm. interossei dorsales', keys: ['dorsal interossei'] }],
  L2: [{ move: 'Kalça addüksiyonu', muscles: 'Addüktör kaslar', keys: ['adductor longus', 'adductor brevis', 'adductor magnus'] }],
  L3: [{ move: 'Kalça addüksiyonu', muscles: 'Addüktör kaslar', keys: ['adductor longus', 'adductor brevis', 'adductor magnus'] }],
  L4: [{ move: 'Diz ekstansiyonu', muscles: 'M. quadriceps femoris', keys: ['rectus femoris', 'vastus lateralis', 'vastus medialis', 'vastus intermedius'] }],
  L5: [
    { move: 'Ayak bileği dorsifleksiyonu', muscles: 'M. tibialis anterior', keys: ['tibialis anterior'] },
    { move: 'Kalça abdüksiyonu', muscles: 'M. gluteus medius', keys: ['gluteus medius'] },
    { move: 'İnversiyon', muscles: 'M. tibialis posterior', keys: ['tibialis posterior'] },
    { move: 'Eversiyon', muscles: 'Mm. fibulares', keys: ['fibularis longus', 'fibularis brevis'] },
  ],
  S1: [
    { move: 'Kalça ekstansiyonu', muscles: 'M. gluteus maximus', keys: ['gluteus maximus'] },
    { move: 'Diz fleksiyonu', muscles: 'Hamstringler', keys: ['biceps femoris', 'semitendinosus', 'semimembranosus'] },
  ],
};
/** Said next to the row when the movement does not belong to the level alone. */
export const ALSO_NOTE: Record<string, string> = {
  C6: 'Biseps C5–C6’dan lif alır; bu yüzden iki düzeyde de bakılır.',
  L4: 'Kuadriseps L2–L4’ten lif alır.',
  L5: 'Bu hareketler komşu köklerle ortaktır.',
  S1: 'Bu kaslar L5–S2 ile ortaktır; S1’e özgü değildir.',
};
const cervical = ['StatPearls · Servikal radikülopati', NBK + 'NBK441828/'] as const;
const lumbar = ['StatPearls · Radiküler bel ağrısı', NBK + 'NBK546593/'] as const;
const screening = ['J Spine Surg 2020 · Servikal kök tablosu', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7154367/table/t1/'] as const;
const legRoots = ['BMC Musculoskelet Disord 2013 · Bacak kasları ve kökleri', 'https://link.springer.com/article/10.1186/1471-2474-14-206/tables/2'] as const;
export const alsoSources = (level: string) => !ALSO_CHECKED[level] ? [] : /^[CT]/.test(level) ? [cervical, screening] : level === 'S1' ? [lumbar, legRoots] : [lumbar];
/** One plain sentence, for the explanation of a question. */
export const alsoSentence = (level: string) => ALSO_CHECKED[level]
  ? `${level} için klinikte ayrıca bakılır: ${ALSO_CHECKED[level].map(a => `${a.move.toLocaleLowerCase('tr')} (${a.muscles})`).join(', ')}.` : '';
