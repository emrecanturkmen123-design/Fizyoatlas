import { THEMES, themeColor, type ThemeId } from './theme-colors';
// Kept in this browser only. web/index.html reads the same key before the first paint.
export const THEME_KEY = 'fizyoatlas.tema.v1';
export const THEME_EVENT = 'fizyoatlas:tema';
const known = (value: string | null | undefined): ThemeId => THEMES.find(t => t.id === value)?.id ?? 'bordo';

export function loadTheme(): ThemeId { try { return known(localStorage.getItem(THEME_KEY)); } catch { return 'bordo'; } }
export function currentTheme(): ThemeId { return typeof document === 'undefined' ? 'bordo' : known(document.documentElement?.dataset.tema); }
export function applyTheme(id: ThemeId) {
  if (id === 'bordo') delete document.documentElement.dataset.tema; else document.documentElement.dataset.tema = id;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColor('#f7eeee', id, 'b'));
  window.dispatchEvent(new Event(THEME_EVENT));
}
export function chooseTheme(id: ThemeId) {
  applyTheme(id);
  try { localStorage.setItem(THEME_KEY, id); } catch { /* The colour still holds for this visit. */ }
}
/** Middle, ring and edge of the soft light behind the model, then the plain colour under it. */
export function sceneColors(id = currentTheme()) {
  return id === 'koyu' ? ['#343a48', '#1d212b', '#0c0e13', '#14171e'] : ['#ffffff', ...['#f7eeee', '#dfc8ca', '#f3e8e8'].map(hex => themeColor(hex, id, 'b'))];
}
