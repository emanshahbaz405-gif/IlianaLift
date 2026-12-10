import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { translations, type TranslationKey } from '@/i18n/translations';
import { LanguageContext, type Language, type LanguageContextValue } from '@/i18n/LanguageContext';

const STORAGE_KEY = 'iliana-lift-language';

function readStoredLanguage(): Language {
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return stored === 'en' || stored === 'fa' ? stored : 'fa';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(readStoredLanguage);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
    window.localStorage.setItem(STORAGE_KEY, lang);
  }, [lang]);

  const setLang = useCallback((next: Language) => setLangState(next), []);

  const value = useMemo<LanguageContextValue>(() => {
    const dict = translations[lang];
    const locale = lang === 'fa' ? 'fa-IR' : 'en-US';

    const t = (key: TranslationKey, vars?: Record<string, string | number>) => {
      let text: string = dict[key];
      if (vars) {
        for (const [name, replacement] of Object.entries(vars)) {
          text = text.split(`{${name}}`).join(String(replacement));
        }
      }
      return text;
    };

    return {
      lang,
      setLang,
      t,
      formatNumber: (num, options) => new Intl.NumberFormat(locale, options).format(num),
      formatDate: (input) =>
        new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric' }).format(
          new Date(input)
        ),
    };
  }, [lang, setLang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
