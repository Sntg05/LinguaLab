import {
  ARTICULATORS,
  DEPENDENTS,
  englishInventory,
  MANNER_CLASSES,
  MANNER_FEATURES,
  PROCESS_EXAMPLES,
  spanishInventory,
} from "@lingualab/core";
import { describe, expect, it } from "vitest";
import { CLASS_TEXT, FEATURE_TEXT, PROCESS_KIND_TEXT, PROCESS_TEXT, SEGMENT_TEXT } from "./content";
import { geometryPayload } from "./payload";

const INVENTORIES = { es: spanishInventory(), en: englishInventory() } as const;

describe("textos de la geometría de rasgos", () => {
  it("cada rasgo y cada nodo del núcleo tiene nombre y definición; cada rasgo, su pregunta", () => {
    const features = [
      "consonantal",
      "sonorant",
      "voice",
      "spreadGlottis",
      ...Object.values(DEPENDENTS).flat(),
      ...MANNER_FEATURES,
    ];
    for (const feature of features) expect(FEATURE_TEXT[feature as keyof typeof FEATURE_TEXT]?.question, feature).toBeDefined();
    for (const node of ARTICULATORS) expect(FEATURE_TEXT[node].definition.es.length).toBeGreaterThan(0);
  });

  it("cada clase de modo tiene su texto", () => {
    for (const mannerClass of MANNER_CLASSES) expect(CLASS_TEXT[mannerClass].manner.en.length).toBeGreaterThan(0);
  });

  it("cada fonema tiene descripción, y uno con marcas «revisar» tiene al menos una nota que las explica", () => {
    for (const language of ["es", "en"] as const) {
      const texts = SEGMENT_TEXT[language];
      const ids = INVENTORIES[language].map((segment) => segment.id);
      expect(Object.keys(texts).sort()).toEqual([...ids].sort());
      for (const segment of INVENTORIES[language]) {
        const reviewNotes = (texts[segment.id]?.notes ?? []).filter((note) => note.kind === "review");
        if (segment.review.length > 0) expect(reviewNotes.length, `${language}/${segment.ipa}`).toBeGreaterThan(0);
        else expect(reviewNotes, `${language}/${segment.ipa}`).toEqual([]);
      }
    }
  });

  it("cada proceso del núcleo tiene su explicación, y cada tipo de proceso su regla", () => {
    for (const example of PROCESS_EXAMPLES) expect(PROCESS_TEXT[example.id], example.id).toBeDefined();
    for (const example of PROCESS_EXAMPLES) expect(PROCESS_KIND_TEXT[example.kind].rule.es.length).toBeGreaterThan(0);
  });

  it("el paquete de un idioma no lleva el otro", () => {
    const es = JSON.stringify(geometryPayload("es"));
    const en = JSON.stringify(geometryPayload("en"));
    expect(es).toContain("oclusiva bilabial sorda");
    expect(es).not.toContain("voiceless bilabial stop");
    expect(en).toContain("voiceless bilabial stop");
    expect(en).not.toContain("oclusiva bilabial sorda");
  });
});
