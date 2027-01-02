import { translations, type Translations } from './i18n';
import { XS } from './i18nExtra';

export interface FlatTranslationRow {
  key: string;
  en: string;
  tr: string;
}

export interface CustomLangItem {
  code: string;
  name: string;
  translations: Record<string, string>;
}

let activeCustomXsMap: Record<string, string> | null = null;

export function setActiveCustomXsMap(map: Record<string, string> | null): void {
  activeCustomXsMap = map;
}

export function getActiveCustomXsValue(enText: string): string | null {
  if (!activeCustomXsMap) return null;
  for (const [k, v] of Object.entries(XS)) {
    if (v.en === enText) {
      const custom = activeCustomXsMap[`xs.${k}`];
      if (custom && custom.trim()) return custom;
    }
  }
  return null;
}

export function getAllTranslationRows(): FlatTranslationRow[] {
  const rows: FlatTranslationRow[] = [];

  const walk = (prefix: string, enObj: unknown, trObj: unknown) => {
    if (!enObj || typeof enObj !== 'object') return;
    for (const key of Object.keys(enObj as Record<string, unknown>)) {
      const enVal = (enObj as Record<string, unknown>)[key];
      const trVal = trObj && typeof trObj === 'object' ? (trObj as Record<string, unknown>)[key] : '';
      const fullKey = prefix ? `${prefix}.${key}` : key;
      if (typeof enVal === 'string') {
        rows.push({
          key: fullKey,
          en: enVal,
          tr: typeof trVal === 'string' ? trVal : enVal,
        });
      } else if (enVal && typeof enVal === 'object') {
        walk(fullKey, enVal, trVal);
      }
    }
  };

  walk('', translations.en, translations.tr);

  for (const [k, v] of Object.entries(XS)) {
    rows.push({
      key: `xs.${k}`,
      en: v.en,
      tr: v.tr,
    });
  }

  return rows;
}

export function countMissingKeys(map: Record<string, string>): number {
  const rows = getAllTranslationRows();
  let missing = 0;
  for (const r of rows) {
    const val = map[r.key];
    if (!val || !val.trim()) missing++;
  }
  return missing;
}

export function buildEffectiveTranslations(customMap: Record<string, string>): Translations {
  const cloneAndFill = (prefix: string, enObj: unknown): unknown => {
    if (typeof enObj === 'string') {
      const v = customMap[prefix];
      return v && v.trim() ? v : enObj;
    }
    if (!enObj || typeof enObj !== 'object') return enObj;
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(enObj as Record<string, unknown>)) {
      const fullKey = prefix ? `${prefix}.${key}` : key;
      out[key] = cloneAndFill(fullKey, (enObj as Record<string, unknown>)[key]);
    }
    return out;
  };

  return cloneAndFill('', translations.en) as Translations;
}
