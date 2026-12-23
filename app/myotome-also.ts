/**
 * Movements that share the root with the key muscle and are also looked at in the clinic.
 * They are never scored as key muscles; the key muscles stay those of the ISNCSCI.
 */
export type AlsoChecked = { move: string; muscle: string };
export const ALSO_CHECKED: Record<string, readonly AlsoChecked[]> = {
  C5: [{ move: 'Omuz abdüksiyonu', muscle: 'deltoid' }],
  C6: [{ move: 'Dirsek fleksiyonu', muscle: 'biceps brachii' }],
  C7: [{ move: 'El bileği fleksiyonu', muscle: 'flexor carpi radialis' }],
  T1: [{ move: 'Parmakları yana açma', muscle: 'dorsal interossei' }],
  L2: [{ move: 'Kalça addüksiyonu', muscle: 'adductor longus' }],
  L3: [{ move: 'Kalça addüksiyonu', muscle: 'adductor longus' }],
  L4: [{ move: 'Diz ekstansiyonu', muscle: 'rectus femoris' }],
  L5: [
    { move: 'Ayak bileği dorsifleksiyonu', muscle: 'tibialis anterior' },
    { move: 'Kalça abdüksiyonu', muscle: 'gluteus medius' },
    { move: 'Ayak inversiyonu', muscle: 'tibialis posterior' },
    { move: 'Ayak eversiyonu', muscle: 'fibularis longus' },
  ],
  S1: [
    { move: 'Kalça ekstansiyonu', muscle: 'gluteus maximus' },
    { move: 'Diz fleksiyonu', muscle: 'semitendinosus' },
  ],
};
export const ALSO_NOTE = 'Bu kaslar da aynı kökten lif alır, ama komşu köklerden de beslenir. Anahtar kasla birlikte yorumla.';
export const alsoChecked = (level: string) => ALSO_CHECKED[level] ?? [];
/** "dirsek fleksiyonu, …" for a sentence. */
export const alsoMoves = (level: string) => alsoChecked(level).map(item => item.move.toLocaleLowerCase('tr')).join(', ');

const neck = ['Boyun radikülopatisi · muayene tablosu, 2020', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7154367/table/t1/'] as const;
const lumbar = ['StatPearls · Radiküler bel ağrısı', 'https://www.ncbi.nlm.nih.gov/books/NBK546593/'] as const;
const sacral = ['Lomber radikülopati muayenesi · kas ve kök tablosu, 2013', 'https://link.springer.com/article/10.1186/1471-2474-14-206/tables/2'] as const;
export const alsoSources = (level: string) => !alsoChecked(level).length ? [] : level === 'S1' ? [sacral] : level[0] === 'L' ? [lumbar] : [neck];
