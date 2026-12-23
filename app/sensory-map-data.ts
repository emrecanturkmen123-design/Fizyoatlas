// Texts and colours of the big sensory map (Klinik > Omurga > Duyu haritası), in our own words.
import type { FigureLook, SensoryMode } from './sensory-figure';
import { CUTANEOUS, SKIN_SOURCES } from './spine-clinic-data';
import { SPINE_CARDS, type SpineLevel } from './spine-level-data';

const ROOT_COLORS: Record<string, string> = {
  V1: '#e6dcd6', V2: '#d6c8c0', V3: '#e6dcd6',
  C2: '#3f78cc', C3: '#6cc3dc', C4: '#3a86cf', C5: '#8fb8f0', C6: '#1f8f94', C7: '#5f7fd6', C8: '#64c8c0',
  T1: '#2f8f58', T2: '#a6d15c', T3: '#4fae6a', T4: '#d3dc58', T5: '#2f8f58', T6: '#a6d15c', T7: '#4fae6a', T8: '#d3dc58', T9: '#2f8f58', T10: '#a6d15c', T11: '#4fae6a', T12: '#d3dc58',
  L1: '#f08a3c', L2: '#f8c945', L3: '#e2603a', L4: '#f7ab57', L5: '#cf4535', S1: '#8f55b5', S2: '#c792dc', S3: '#7d3fa6', S4: '#7d3fa6', S5: '#7d3fa6',
};
const NO_REFLEX = 'Rutin bakılan tendon refleksi yok.';
/** Roots without a vertebra of their own in the level cards. */
const MORE: Record<string, { area: string; reflex: string }> = {
  C8: { area: 'Yüzük ve küçük parmak, elin iç yanı ve önkolun alt iç yanı', reflex: NO_REFLEX },
  S1: { area: 'Uyluğun ve baldırın arka dış yanı, topuk, ayağın dış kenarı ve tabanın dış bölümü', reflex: 'Aşil refleksi.' },
  S2: { area: 'Kalçanın ortası, uyluğun arkası, diz çukuru ve baldırın üstü; önde genital bölge', reflex: NO_REFLEX },
  S3: { area: 'Kalçanın iç bölümü ve oturma çıkıntısının üstü; önde genital bölge', reflex: NO_REFLEX },
  S4: { area: 'Perine ve anüs çevresi', reflex: NO_REFLEX },
  S5: { area: 'Anüse en yakın deri', reflex: NO_REFLEX },
  V1: { area: 'Alın, saçlı derinin önü, üst göz kapağı ve burun sırtı', reflex: '' },
  V2: { area: 'Alt göz kapağı, yanak ve üst dudak', reflex: '' },
  V3: { area: 'Alt dudak ve çene; çene köşesi boyun köklerinindir', reflex: '' },
};
export const MAP_ROOTS = Object.keys(ROOT_COLORS);
export const rootText = (id: string) => MORE[id] ?? SPINE_CARDS[id as SpineLevel];

type SkinNerve = { name: string; short: string; roots: string; area: string; color: string; card?: string };
const leg = (id: keyof typeof CUTANEOUS, short: string, color: string, area = CUTANEOUS[id].area): SkinNerve => ({ ...CUTANEOUS[id], short, color, area });
const trigeminal = 'Omurilik kökü değil; beşinci kafa siniri (n. trigeminus)', ofRadial = 'N. radialis dalı (C5–T1)';
export const SKIN_NERVE_GROUPS: readonly (readonly [string, Record<string, SkinNerve>])[] = [
  ['Baş ve boyun', {
    V1: { name: 'N. ophthalmicus (V1)', short: 'V1', roots: trigeminal, area: MORE.V1.area, color: '#efb27a' },
    V2: { name: 'N. maxillaris (V2)', short: 'V2', roots: trigeminal, area: MORE.V2.area, color: '#e08f9f' },
    V3: { name: 'N. mandibularis (V3)', short: 'V3', roots: trigeminal, area: 'Alt dudak, çene ve kulağın bir bölümü; çene köşesi hariç', color: '#a9bf6a' },
    'greater-occipital': { name: 'N. occipitalis major', short: 'Occipitalis major', roots: 'C2, bazen C3 katkısıyla', area: 'Başın arkası, tepeye kadar', color: '#5f93d6' },
    'lesser-occipital': { name: 'N. occipitalis minor', short: 'Occipitalis minor', roots: 'C2, bazen C3 katkısıyla', area: 'Kulağın arkasındaki saçlı deri', color: '#e6bd4a' },
    'great-auricular': { name: 'N. auricularis magnus', short: 'Auricularis magnus', roots: 'C2–C3', area: 'Çene köşesi, parotis bezinin üstü ve kulağın arkası', color: '#46a39e' },
    'transverse-cervical': { name: 'N. transversus colli', short: 'Transversus colli', roots: 'C2–C3', area: 'Boynun önü', color: '#b884cc' },
    supraclavicular: { name: 'Nn. supraclaviculares', short: 'Supraclaviculares', roots: 'C3–C4', area: 'Köprücük kemiği çevresi ve omuzun üstü', color: '#ec8f4e' },
  }],
  ['Gövde', {
    'intercostal-anterior': { name: 'Nn. intercostales, ön deri dalları', short: 'İnterkostal ön dallar', roots: 'T1–T11, en altta T12', area: 'Göğsün ve karnın önü', color: '#a3d08a' },
    'intercostal-lateral': { name: 'Nn. intercostales, yan deri dalları', short: 'İnterkostal yan dallar', roots: 'T2–T11, en altta T12', area: 'Göğsün ve karnın yanı, sırtın dış bölümü', color: '#4b9f66' },
    'dorsal-rami': { name: 'Spinal sinirlerin arka dalları', short: 'Arka dallar', roots: 'Her düzeyde o düzeyin kökü', area: 'Ense ve sırtın orta bölümü', color: '#86b3e3' },
    iliohypogastric: leg('iliohypogastric', 'Iliohypogastricus', '#8f83d6'), ilioinguinal: leg('ilioinguinal', 'Ilioinguinalis', '#e79ac6'),
    genitofemoral: leg('genitofemoral', 'Genitofemoralis', '#4fb0ba'), pudendal: leg('pudendal', 'Pudendus', '#a32a55', 'Perine, anüs çevresi ve genital bölge'),
  }],
  ['Kol ve el', {
    axillary: { name: 'N. axillaris', short: 'Axillaris', roots: 'C5–C6', area: 'Deltoid kasının alt bölümünün üstü', color: '#d9594f' },
    'radial-arm': { name: 'N. radialis, üst kol dalları', short: 'Radialis, üst kol', roots: 'C5–T1', area: 'Üst kolun alt dış yanı ve arkası', color: '#efc04a' },
    'medial-arm': { name: 'N. cutaneus brachii medialis ve n. intercostobrachialis', short: 'Cut. brachii medialis', roots: 'C8–T1; koltuk altına yakın bölüm T2', area: 'Üst kolun iç yanı ve koltuk altı', color: '#9482cf' },
    'medial-forearm': { name: 'N. cutaneus antebrachii medialis', short: 'Cut. antebrachii medialis', roots: 'C8–T1', area: 'Önkolun iç yanı', color: '#5fb9b2' },
    'lateral-forearm': { name: 'N. cutaneus antebrachii lateralis', short: 'Cut. antebrachii lateralis', roots: 'N. musculocutaneus dalı (C5–C7)', area: 'Önkolun dış yanı', color: '#4a86cc' },
    'posterior-forearm': { name: 'N. cutaneus antebrachii posterior', short: 'Cut. antebrachii posterior', roots: ofRadial, area: 'Önkolun arkasının ortası, el bileğine kadar', color: '#c6d562' },
    'superficial-radial': { name: 'N. radialis, yüzeysel dal', short: 'Radialis, yüzeysel dal', roots: ofRadial, area: 'El sırtının dış bölümü ve ilk üç parmağın sırtı; parmak uçları hariç', color: '#e9914a' },
    median: { name: 'N. medianus', short: 'Medianus', roots: 'C6–T1, bazen C5 katkısıyla', area: 'Avucun dış bölümü, ilk üç parmak ve yüzük parmağının dış yarısı; sırtta bu parmakların uçları', color: '#f3cf5b' },
    ulnar: { name: 'N. ulnaris', short: 'Ulnaris', roots: 'C8–T1', area: 'Elin iç bölümü, küçük parmak ve yüzük parmağının iç yarısı', color: '#b95fa6' },
  }],
  ['Kalça, bacak ve ayak', {
    clunial: leg('clunial', 'Nn. clunium', '#bccb62'), 'lateral-femoral-cutaneous': leg('lateral-femoral-cutaneous', 'Cut. femoris lateralis', '#f0b843'), femoral: leg('femoral', 'Femoralis', '#6fa6ea'), obturator: leg('obturator', 'Obturatorius', '#cf5a3c'),
    'posterior-femoral-cutaneous': leg('posterior-femoral-cutaneous', 'Cut. femoris posterior', '#8a63c4'), saphenous: leg('saphenous', 'Saphenus', '#3c93c2'), 'lateral-sural': leg('lateral-sural', 'Cut. surae lateralis', '#49ab72'), 'medial-sural': leg('medial-sural', 'Cut. surae medialis', '#f0d052'), sural: leg('sural', 'Suralis', '#ea9144'),
    'superficial-fibular': leg('superficial-fibular', 'Fibularis superficialis', '#dd5a54'), 'deep-fibular': leg('deep-fibular', 'Fibularis profundus', '#23694c'),
    calcaneal: leg('calcaneal', 'Rr. calcanei', '#c79a66'), 'medial-plantar': leg('medial-plantar', 'Plantaris medialis', '#8cc043'), 'lateral-plantar': leg('lateral-plantar', 'Plantaris lateralis', '#5280cf'),
  }],
];
export const SKIN_NERVES: Record<string, SkinNerve> = Object.assign({}, ...SKIN_NERVE_GROUPS.map(g => g[1]));
const order = Object.keys(SKIN_NERVES);
/** Seen best from behind, though a small part of the area is also on the front. */
export const FROM_BEHIND: readonly string[] = ['S1', 'S2', 'S3', 'sural', 'pudendal'];

export const SENSORY_LOOK: Record<SensoryMode, FigureLook> = {
  kok: { color: id => ROOT_COLORS[id], name: id => id },
  sinir: { color: id => SKIN_NERVES[id].color, name: id => SKIN_NERVES[id].short, number: id => order.indexOf(id) + 1 },
};
const teachMe = (name: string, page: string) => [`TeachMeAnatomy · ${name}`, `https://teachmeanatomy.info/${page}/`] as const, wiki = (name: string, page: string) => [`Wikipedia · ${name}`, `https://en.wikipedia.org/wiki/${page}`] as const;
export const MAP_SOURCES: Record<SensoryMode, readonly (readonly [string, string])[]> = {
  kok: [['Kenhub · Dermatomes', 'https://www.kenhub.com/en/library/anatomy/dermatomes'], ['Cleveland Clinic · Dermatomes', 'https://my.clevelandclinic.org/health/body/24379-dermatomes'], ['ASIA · ISNCSCI muayene formu', 'https://asia-spinalinjury.org/international-standards-neurological-classification-sci-isncsci-worksheet/'], SKIN_SOURCES[0]],
  sinir: [teachMe('Kolun deri innervasyonu', 'upper-limb/nerves/cutaneous-innervation'), wiki('Trigeminal nerve', 'Trigeminal_nerve'), wiki('Greater occipital nerve', 'Greater_occipital_nerve'), wiki('Lesser occipital nerve', 'Lesser_occipital_nerve'), wiki('Great auricular nerve', 'Great_auricular_nerve'),
    wiki('Transverse cervical nerve', 'Transverse_cervical_nerve'), wiki('Supraclavicular nerves', 'Supraclavicular_nerves'), wiki('Intercostal nerves', 'Intercostal_nerves'), wiki('Dorsal ramus of spinal nerve', 'Dorsal_ramus_of_spinal_nerve'), ...SKIN_SOURCES.slice(1)],
};
