// Nyelv: magyar vagy angol. A választás a gépen marad (localStorage), alapból a rendszer nyelve.
export type Lang = 'hu' | 'en';
const KEY = 'aero-lang';
export const lang: Lang = (() => {
  try { const s = localStorage.getItem(KEY); if (s === 'hu' || s === 'en') return s; } catch { /* */ }
  return (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('hu')) ? 'hu' : 'en';
})();
export const L = (hu: string, en: string): string => (lang === 'en' ? en : hu);
export const locale = lang === 'en' ? 'en-GB' : 'hu-HU';
export function setLang(l: Lang): void { try { localStorage.setItem(KEY, l); } catch { /* */ } location.reload(); }
