import { describe, expect, it } from "vitest";
import { chunkSentence, type PhraseLabel, type TaggedWord, toBrackets } from "./index";

const tagged = (spec: string): TaggedWord[] =>
  spec
    .trim()
    .split(/\s+/)
    .map((pair) => {
      const [word = "", upos = ""] = pair.split("/");
      return { word, upos };
    });

const LABELS_ES = { S: "S", NP: "SN", VP: "SV", PP: "SP", AP: "SAdj" } as const;
const LABELS_EN = { S: "S", NP: "NP", VP: "VP", PP: "PP", AP: "AP" } as const;

const bracketsOf = (
  spec: string,
  labels: Readonly<Record<PhraseLabel, string>> = LABELS_ES,
): string => {
  const result = chunkSentence(tagged(spec));
  if (!result.ok) throw new Error(`no se analizó: ${JSON.stringify(result.error)}`);
  return toBrackets(result.value, labels);
};

describe("chunkSentence", () => {
  it("la oración de la portada: S → SN SV", () => {
    expect(bracketsOf("la/DET lluvia/NOUN cae/VERB")).toBe(
      "[S [SN [Det la] [N lluvia]] [SV [V cae]]]",
    );
  });

  it("objeto directo, adjetivos y un sintagma preposicional", () => {
    expect(bracketsOf("el/DET perro/NOUN negro/ADJ come/VERB carne/NOUN")).toBe(
      "[S [SN [Det el] [N perro] [Adj negro]] [SV [V come] [SN [N carne]]]]",
    );
    expect(bracketsOf("la/DET niña/NOUN juega/VERB en/ADP el/DET parque/NOUN")).toBe(
      "[S [SN [Det la] [N niña]] [SV [V juega] [SP [P en] [SN [Det el] [N parque]]]]]",
    );
  });

  it("el SP dentro del SN, y la etiqueta en inglés", () => {
    expect(bracketsOf("la/DET casa/NOUN de/ADP María/PROPN es/AUX grande/ADJ", LABELS_EN)).toBe(
      "[S [NP [Det la] [N casa] [PP [P de] [NP [N María]]]] [VP [V es] [AP [Adj grande]]]]",
    );
  });

  it("sujeto tácito, pronombre sujeto, clítico, negación y auxiliar", () => {
    expect(bracketsOf("llueve/VERB")).toBe("[S [SV [V llueve]]]");
    expect(bracketsOf("ella/PRON canta/VERB")).toBe("[S [SN [Pron ella]] [SV [V canta]]]");
    expect(bracketsOf("Ana/PROPN no/ADV lo/PRON ha/AUX visto/VERB")).toBe(
      "[S [SN [N Ana]] [SV [Adv no] [Pron lo] [Aux ha] [V visto]]]",
    );
  });

  it("un numeral como determinante y un adverbio al final", () => {
    expect(bracketsOf("dos/NUM gatos/NOUN duermen/VERB mucho/ADV")).toBe(
      "[S [SN [Num dos] [N gatos]] [SV [V duermen] [Adv mucho]]]",
    );
  });

  it("ignora la puntuación final", () => {
    expect(bracketsOf("la/DET lluvia/NOUN cae/VERB ./PUNCT")).toBe(
      "[S [SN [Det la] [N lluvia]] [SV [V cae]]]",
    );
  });

  it("dice por qué no analiza: vacía, sin verbo, coordinación o una palabra que no encaja", () => {
    expect(chunkSentence([])).toEqual({ ok: false, error: { code: "empty" } });
    expect(chunkSentence(tagged("la/DET casa/NOUN"))).toEqual({
      ok: false,
      error: { code: "no-verb" },
    });
    expect(chunkSentence(tagged("Ana/PROPN canta/VERB y/CCONJ baila/VERB"))).toEqual({
      ok: false,
      error: { code: "unsupported", word: "y", index: 2 },
    });
    expect(chunkSentence(tagged("la/DET casa/NOUN ,/PUNCT cae/VERB"))).toEqual({
      ok: false,
      error: { code: "unsupported", word: ",", index: 2 },
    });
  });

  it("nunca deja palabras fuera del árbol", () => {
    const result = chunkSentence(
      tagged("el/DET viejo/ADJ barco/NOUN del/ADP puerto/NOUN zarpa/VERB hoy/ADV"),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const words = toBrackets(result.value, LABELS_ES)
      .match(/ [^\s[\]]+\]/g)
      ?.map((w) => w.slice(1, -1));
    expect(words).toEqual(["el", "viejo", "barco", "del", "puerto", "zarpa", "hoy"]);
  });
});
