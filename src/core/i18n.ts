import { ref } from 'vue';
import { HASH } from './hash';

export type Lang = 'zh' | 'en';

const KEY = 'lawnwatch.lang';

function initialLang(): Lang {
  // A hash override wins and is not persisted, so tests and shared links can force a language.
  const h = HASH.lang;
  if (h === 'en' || h === 'zh') return h;
  try {
    const stored = localStorage.getItem(KEY);
    if (stored === 'en' || stored === 'zh') return stored;
  } catch {
    /* storage can be unavailable on file:// or in private mode */
  }
  return 'zh';
}

/** Reactive current language. Defaults to Chinese on a fresh profile. */
export const lang = ref<Lang>(initialLang());

export function getLang(): Lang {
  return lang.value;
}

export function isZh(): boolean {
  return lang.value === 'zh';
}

export function pick(zh: string, en: string): string {
  return lang.value === 'zh' ? zh : en;
}

export function setLang(next: Lang): void {
  lang.value = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    /* ignore */
  }
  if (typeof document !== 'undefined') document.documentElement.lang = next === 'zh' ? 'zh-CN' : 'en';
}

export function toggleLang(): void {
  setLang(lang.value === 'zh' ? 'en' : 'zh');
}

if (typeof document !== 'undefined') document.documentElement.lang = lang.value === 'zh' ? 'zh-CN' : 'en';
