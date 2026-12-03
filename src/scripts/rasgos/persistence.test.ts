import { describe, expect, it } from "vitest";
import { defaultPrefs, GEOMETRY_KEY, loadPrefs, savePrefs } from "./persistence";

const memory = (initial?: string) => {
  const data = new Map<string, string>(initial === undefined ? [] : [[GEOMETRY_KEY, initial]]);
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    data,
  };
};

describe("preferencias de la geometría de rasgos", () => {
  it("guarda y recupera lo mismo", () => {
    const storage = memory();
    const prefs = { language: "en" as const, seseo: true, yeismo: false, done: { es: ["p"], en: ["i", "h"] } };
    expect(savePrefs(storage, prefs)).toBe(true);
    expect(loadPrefs(storage, "es")).toEqual(prefs);
  });

  it("sin guardado, o con uno ilegible, usa la lengua de la página", () => {
    expect(loadPrefs(memory(), "en")).toEqual(defaultPrefs("en"));
    expect(loadPrefs(memory("{no es json"), "es")).toEqual(defaultPrefs("es"));
    expect(loadPrefs(null, "es")).toEqual(defaultPrefs("es"));
  });

  it("descarta campo por campo lo que no entiende", () => {
    const prefs = loadPrefs(memory(JSON.stringify({ language: "fr", seseo: "sí", done: { es: ["p", 3] } })), "es");
    expect(prefs).toEqual({ language: "es", seseo: false, yeismo: false, done: { es: ["p"], en: [] } });
  });

  it("si el navegador no deja guardar, lo dice sin romper", () => {
    const broken = { getItem: () => null, setItem: () => { throw new Error("cuota"); } };
    expect(savePrefs(broken, defaultPrefs("es"))).toBe(false);
    expect(savePrefs(null, defaultPrefs("es"))).toBe(false);
  });
});
