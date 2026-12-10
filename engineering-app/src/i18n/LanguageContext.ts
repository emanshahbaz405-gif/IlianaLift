import { createContext } from 'react';
import { translations, type TranslationKey } from '@/i18n/translations';

export type Language = keyof typeof translations;

export interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  formatDate: (value: string | Date) => string;
}

export const LanguageContext = createContext<LanguageContextValue | null>(null);
