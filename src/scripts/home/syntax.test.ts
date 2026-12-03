import { readFileSync } from "node:fs";
import { parsePosModel, tagRequiringVerb } from "@lingualab/core";
import { describe, expect, it } from "vitest";
import { ENGINE_VERSIONS } from "../../config/engines";
import { splitForTagging } from "../pos/rules";
import { analyseSentence, failureText, heroLayout, PHRASE_LABELS } from "./syntax";

/** El modelo real que sirve el sitio: el árbol de la portada depende de cómo etiqueta. */
const model = (() => {
  const parsed = parsePosModel(readFileSync(`public/pos/${ENGINE_VERSIONS.pos}/es.tsv`, "utf8"));
  if (!parsed.ok) throw new Error("el modelo POS del español no se pudo leer");
  return parsed.value;
})();

const analyse = (sentence: string, locale: "es" | "en" = "es") => {
  const tokens = splitForTagging(sentence, "es");
  return analyseSentence(
    tokens,
    tagRequiringVerb(
      model,
      tokens.map((token) => token.text),
    ),
    PHRASE_LABELS[locale],
  );
};

describe("el árbol de la portada con el etiquetador real", () => {
  it.each([
    ["la lluvia cae", "[S [SN [Det la] [N lluvia]] [SV [V cae]]]"],
    ["el perro come carne", "[S [SN [Det el] [N perro]] [SV [V come] [SN [N carne]]]]"],
    ["el gato duerme", "[S [SN [Det el] [N gato]] [SV [V duerme]]]"],
    [
      "la niña juega en el parque",
      "[S [SN [Det la] [N niña]] [SV [V juega] [SP [P en] [SN [Det el] [N parque]]]]]",
    ],
    ["la casa es grande", "[S [SN [Det la] [N casa]] [SV [V es] [SAdj [Adj grande]]]]"],
  ])("«%s»", (sentence, brackets) => {
    expect(analyse(sentence)).toEqual({ kind: "tree", brackets, contractions: [] });
  });

  it("separa «del» como el etiquetador y lo dice", () => {
    const outcome = analyse("el barco del puerto zarpa");
    expect(outcome.kind === "tree" && outcome.contractions).toEqual(["del"]);
    expect(outcome.kind === "tree" && outcome.brackets).toContain("[SP [P de] [SN [Det el] [N puerto]]]");
  });

  it("usa los rótulos de la página en inglés", () => {
    expect(analyse("la lluvia cae", "en")).toMatchObject({ brackets: "[S [NP [Det la] [N lluvia]] [VP [V cae]]]" });
  });

  it("una coordinación no se dibuja: se dice dónde se detuvo", () => {
    const outcome = analyse("la lluvia cae y el viento sopla");
    expect(outcome).toEqual({ kind: "failure", error: { code: "unsupported", word: "y", index: 3 } });
    const strings = {
      loading: "",
      caption: "",
      automatic: "",
      contraction: "",
      empty: "vacía",
      noVerb: "sin verbo en «{sentence}»",
      unsupported: "no llega hasta «{word}»",
      unavailable: "",
    };
    expect(outcome.kind === "failure" && failureText(outcome.error, "x", strings)).toBe("no llega hasta «y»");
  });
});

describe("heroLayout", () => {
  it("una rama por hijo, las de la palabra marcadas como léxicas, y todo dentro del dibujo", () => {
    const layout = heroLayout("[S [SN [Det la] [N lluvia]] [SV [V cae]]]");
    expect(layout.labels.map((label) => label.text).sort()).toEqual(
      ["S", "SN", "SV", "Det", "N", "V", "la", "lluvia", "cae"].sort(),
    );
    expect(layout.edges).toHaveLength(8);
    expect(layout.edges.filter((edge) => edge.lexical)).toHaveLength(3);
    for (const label of layout.labels) {
      expect(label.x).toBeGreaterThan(0);
      expect(label.x).toBeLessThan(layout.width);
      expect(label.y).toBeLessThan(layout.height);
    }
  });

  it("en una oración larga, ningún rótulo pisa a su vecino", () => {
    const layout = heroLayout(
      "[S [SN [Det el] [Adj viejo] [N barco] [SP [P de] [SN [Det el] [N puerto]]]] [SV [V zarpa] [Adv hoy]]]",
    );
    const width = (text: string) => Math.max(20, [...text].length * 7.8 + 6);
    const rows = new Map<number, { from: number; to: number }[]>();
    for (const label of layout.labels) {
      const span = { from: label.x - width(label.text) / 2, to: label.x + width(label.text) / 2 };
      rows.set(label.y, [...(rows.get(label.y) ?? []), span]);
    }
    for (const spans of rows.values()) {
      const sorted = [...spans].sort((a, b) => a.from - b.from);
      for (const [i, span] of sorted.entries()) {
        const next = sorted[i + 1];
        if (next !== undefined) expect(span.to).toBeLessThanOrEqual(next.from);
      }
    }
  });
});
