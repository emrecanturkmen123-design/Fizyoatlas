// Colour themes. The site is drawn in bordo; every other theme is computed from it, so the style sheets hold one set of
// colours. Lacivert only turns the hue. Zümrüt, Kehribar and Gül also tint the panels and brighten the accent, within 4.5:1.
// Koyu turns light surfaces dark and dark text light. Each colour is mapped by its role: text, edge, surface or shadow.
export type ThemeId = 'bordo' | 'lacivert' | 'zumrut' | 'kehribar' | 'gul' | 'koyu';
export type Role = 't' | 'e' | 'b' | 'r' | 's';
export const THEMES: { id: ThemeId; name: string; hue: number; strength: number; vivid?: boolean; dark?: boolean }[] = [
  { id: 'bordo', name: 'Bordo', hue: 10, strength: 1 },
  { id: 'lacivert', name: 'Lacivert', hue: 262, strength: .95 },
  { id: 'zumrut', name: 'Zümrüt', hue: 157, strength: 1, vivid: true },
  { id: 'kehribar', name: 'Kehribar', hue: 58, strength: 1, vivid: true },
  { id: 'gul', name: 'Gül', hue: 354, strength: 1.15, vivid: true },
  { id: 'koyu', name: 'Koyu', hue: 265, strength: 1, dark: true },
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
// The colour with this luminance, hue and at most this chroma that a screen can show.
function paint(target: number, wanted: number, hue: number, alpha: string) {
  for (let chroma = wanted; ; chroma = chroma < .0005 ? 0 : chroma * .97) {
    let low = 0, high = 1;
    for (let i = 0; i < 30; i++) { const L = (low + high) / 2; if (luminance(fromOklch(L, chroma, hue)) < target) low = L; else high = L; }
    const next = fromOklch(low, chroma, hue);
    if (chroma && next.some(v => v < -.0005 || v > 1.0005)) continue;
    return '#' + next.map(v => Math.round(gamma(Math.min(1, Math.max(0, v))) * 255).toString(16).padStart(2, '0')).join('') + alpha;
  }
}
function darkColor(hex: string, role: Role) {
  const { rgb, alpha } = split(hex), y = luminance(rgb), { chroma, hue } = oklch(rgb), strong = chroma > .08;
  const [c, h] = strong || (chroma > .015 && !isThemeColor(hex)) ? [chroma, hue] : [.012, 265];
  // Text keeps a luminance of .36 or more: 4.5:1 on the lightest panel of Koyu, also where the model shines through.
  const light = (least = 0) => paint(Math.max(least, Math.min(strong ? .42 : .87, 1.05 / (y + .05) * .075 - .05)), Math.min(c, .13), h, alpha);
  if (role === 's') return strong ? light() : y > .35 && !alpha ? paint(.016, .012, 265, alpha) : hex;
  if (role === 't') return y > .35 ? hex : light(.36);
  if (role === 'e') return y > .35 ? paint(.045 + (1 - y) * .1, Math.min(c, .06), h, alpha) : light();
  if (role === 'r' && y > .999) return paint(.045, .02, 265, alpha);
  if (y > .35) return paint(.016 + (1 - y) * .05, c === .012 ? .014 : Math.min(.05, c * 1.6), h, alpha);
  if (alpha && parseInt(alpha.padEnd(2, alpha), 16) < 90) return light();
  return strong ? paint(Math.min(.12, Math.max(y, .09)), c, h, alpha) : y < .03 ? paint(.045, .025, 265, alpha) : hex;
}
export function themeColor(hex: string, id: ThemeId, role: Role = 't') {
  const theme = THEMES.find(t => t.id === id);
  if (!theme || id === 'bordo') return hex;
  if (theme.dark) return darkColor(hex, role);
  if (role === 'r') role = 'b';
  const { rgb, alpha } = split(hex), y = luminance(rgb), { chroma } = oklch(rgb);
  if (theme.vivid && role === 'b' && y > .999) return paint(.945, .022, theme.hue, alpha);
  if (!isThemeColor(hex)) return hex;
  if (!theme.vivid) return paint(y, chroma * theme.strength, theme.hue, alpha);
  if (y > .5) return paint(y, Math.min(.085, chroma * 3.2), theme.hue, alpha);
  if (chroma > .09) return paint(role === 'b' ? Math.min(.175, y * 3) : Math.min(.13, y * 2.3), .2, theme.hue, alpha);
  if (role === 'b' && y < .03) return paint(Math.max(y, .035), .09, theme.hue, alpha);
  // Small grey text makes up for the tinted panel under it.
  return paint(role === 't' && y > .05 ? (y + .05) * .88 - .05 : y, chroma * 1.3, theme.hue, alpha);
}
