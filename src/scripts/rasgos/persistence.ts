/* ============================================================
   LinguaLab — geometría de rasgos: preferencias guardadas

   La lengua elegida, los subsistemas del español y los fonemas ya construidos,
   en el `localStorage` de este navegador. Nada sale de él. Un valor que no se
   entiende se descarta campo por campo: un guardado viejo no rompe la página.
   ============================================================ */

import type { InventoryLanguage } from "@lingualab/core";

export const GEOMETRY_KEY = "lingualab:geometry:v1";

export type PrefsStorage = Pick<Storage, "getItem" | "setItem"> | null;

export interface GeometryPrefs {
  readonly language: InventoryLanguage;
  readonly seseo: boolean;
  readonly yeismo: boolean;
  readonly done: { readonly es: readonly string[]; readonly en: readonly string[] };
}

export const defaultPrefs = (language: InventoryLanguage): GeometryPrefs => ({
  language,
  seseo: false,
  yeismo: false,
  done: { es: [], en: [] },
});

const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];

export const loadPrefs = (storage: PrefsStorage, language: InventoryLanguage): GeometryPrefs => {
  const fallback = defaultPrefs(language);
  let raw: unknown;
  try {
    raw = JSON.parse(storage?.getItem(GEOMETRY_KEY) ?? "null");
  } catch {
    return fallback;
  }
  if (typeof raw !== "object" || raw === null) return fallback;
  const record = raw as Record<string, unknown>;
  const done = (typeof record["done"] === "object" && record["done"] !== null ? record["done"] : {}) as Record<
    string,
    unknown
  >;
  return {
    language: record["language"] === "en" || record["language"] === "es" ? record["language"] : language,
    seseo: record["seseo"] === true,
    yeismo: record["yeismo"] === true,
    done: { es: strings(done["es"]), en: strings(done["en"]) },
  };
};

export const savePrefs = (storage: PrefsStorage, prefs: GeometryPrefs): boolean => {
  try {
    storage?.setItem(GEOMETRY_KEY, JSON.stringify(prefs));
    return storage !== null;
  } catch {
    return false;
  }
};

export const browserStorage = (): PrefsStorage => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};
