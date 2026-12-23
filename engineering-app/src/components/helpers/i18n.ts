import { useLanguage as useAppLanguage } from "@/i18n/useLanguage";
import type { TranslationKey } from "@/i18n/translations";
export function useLanguage(){const language=useAppLanguage();return {tr:(key:string)=>language.t(key as TranslationKey) ?? key,direction:language.lang==="fa"?"rtl" as const:"ltr" as const,formatNumber:language.formatNumber,lang:language.lang};}
