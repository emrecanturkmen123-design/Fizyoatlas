// Colour themes. The site is drawn in bordo; every other theme is computed from it, so the style sheets hold one set of
// colours. A colour keeps its luminance and only its hue and strength change: all contrast ratios stay those of bordo.
export type ThemeId = 'bordo' | 'lacivert' | 'petrol' | 'mor' | 'antrasit';
export const THEMES: { id: ThemeId; name: string; hue: number; strength: number }[] = [
  { id: 'bordo', name: 'Bordo', hue: 10, strength: 1 },
  { id: 'lacivert', name: 'Lacivert', hue: 262, strength: .95 },
  { id: 'petrol', name: 'Petrol', hue: 205, strength: .9 },
  { id: 'mor', name: 'Mor', hue: 308, strength: .95 },
  { id: 'antrasit', name: 'Antrasit', hue: 255, strength: .16 },
];

const linear = (v: number) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const gamma = (v: number) => v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055;
const luminance = ([r, g, b]: number[]) => .2126 * r! + .7152 * g! + .0722 * b!;
function split(hex: string) {
  let digits = hex.slice(1).toLowerCase();
  if (digits.length < 6) digits = [...digits].map(c => c + c).join('');
  return { rgb: [0, 2, 4].map(i => linear(parseInt(digits.slice(i, i + 2), 16) / 255)), alpha: digits.slice(6) };
}
function oklch([r, g, b]: number[]) {
  const l = Math.cbrt(.4122214708 * r! + .5363325363 * g! + .0514459945 * b!), m = Math.cbrt(.2119034982 * r! + .6806995451 * g! + .1073969566 * b!), s = Math.cbrt(.0883024619 * r! + .2817188376 * g! + .6299787005 * b!);
  const A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .808675766 * s;
  return { chroma: Math.hypot(A, B), hue: (Math.atan2(B, A) * 180 / Math.PI + 360) % 360 };
}
function fromOklch(L: number, chroma: number, hue: number) {
  const A = chroma * Math.cos(hue * Math.PI / 180), B = chroma * Math.sin(hue * Math.PI / 180);
  const l = (L + .3963377774 * A + .2158037573 * B) ** 3, m = (L - .1055613458 * A - .0638541728 * B) ** 3, s = (L - .0894841775 * A - 1.291485548 * B) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
}

// Bordo and its tinted greys. Meaning colours (wrong, resistance, muscle, bone …) start at hue 30, see validate-themes.mjs.
export function isThemeColor(hex: string) {
  const { chroma, hue } = oklch(split(hex).rgb);
  return chroma > .002 && (hue > 340 || hue < 24);
}
export function themeColor(hex: string, id: ThemeId) {
  const theme = THEMES.find(t => t.id === id);
  if (!theme || id === 'bordo' || !isThemeColor(hex)) return hex;
  const { rgb, alpha } = split(hex), target = luminance(rgb);
  for (let chroma = oklch(rgb).chroma * theme.strength; ; chroma = chroma < .0005 ? 0 : chroma * .97) {
    let low = 0, high = 1;
    for (let i = 0; i < 30; i++) { const L = (low + high) / 2; if (luminance(fromOklch(L, chroma, theme.hue)) < target) low = L; else high = L; }
    const next = fromOklch(low, chroma, theme.hue);
    if (chroma && next.some(v => v < -.0005 || v > 1.0005)) continue;
    return '#' + next.map(v => Math.round(gamma(Math.min(1, Math.max(0, v))) * 255).toString(16).padStart(2, '0')).join('') + alpha;
  }
}
