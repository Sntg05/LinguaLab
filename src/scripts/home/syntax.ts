/* ============================================================
   LinguaLab — portada: el árbol de constituyentes en vivo

   La frase del recuadro de la portada se transcribe (`transcriber.ts`) y se
   analiza aquí, con lo que el sitio ya tiene: el etiquetador de categorías
   (UPOS) y unas reglas de constituyentes para oraciones simples
   (`chunkSentence` del núcleo). La disposición es la de ArborLab
   (`trees/layout.ts`) con medidas compactas.

   El modelo del etiquetador (~0,8 MB comprimido) se pide con la primera tecla,
   nunca al abrir la portada. Cuando la oración se sale de las reglas, el árbol
   se quita y se dice por qué: un árbol equivocado enseña peor que ninguno.
   ============================================================ */

import {
  type ChunkError,
  chunkSentence,
  type PhraseLabel,
  toBrackets,
} from "@lingualab/core";
import type { TaggableToken } from "../pos/rules";
import { layoutTree } from "../trees/layout";
import { parseBrackets, type TreeNode } from "../trees/parse";

export const PHRASE_LABELS: Readonly<Record<"es" | "en", Readonly<Record<PhraseLabel, string>>>> = {
  es: { S: "S", NP: "SN", VP: "SV", PP: "SP", AP: "SAdj" },
  en: { S: "S", NP: "NP", VP: "VP", PP: "PP", AP: "AP" },
};

export type TreeOutcome =
  | { readonly kind: "tree"; readonly brackets: string; readonly contractions: readonly string[] }
  | { readonly kind: "failure"; readonly error: ChunkError };

/** Las palabras etiquetadas, al árbol en notación de corchetes (o la razón de no hacerlo). */
export const analyseSentence = (
  tokens: readonly TaggableToken[],
  tags: readonly string[],
  labels: Readonly<Record<PhraseLabel, string>>,
): TreeOutcome => {
  const result = chunkSentence(tokens.map((token, index) => ({ word: token.text, upos: tags[index] ?? "X" })));
  if (!result.ok) return { kind: "failure", error: result.error };
  const contractions = [...new Set(tokens.flatMap((token) => (token.contraction === undefined ? [] : [token.contraction])))];
  return { kind: "tree", brackets: toBrackets(result.value, labels), contractions };
};

export interface HeroTreeLayout {
  readonly width: number;
  readonly height: number;
  readonly edges: readonly { x1: number; y1: number; x2: number; y2: number; lexical: boolean }[];
  readonly labels: readonly { x: number; y: number; text: string; leaf: boolean }[];
}

/** Medidas del dibujo de la portada: más compacto que el lienzo de ArborLab. */
const CONFIG = { nodeHeight: 18, hGap: 8, vGap: 22, pad: 12 } as const;
/** El ancho de un rótulo con la letra de la portada (14-15 px), y un margen corto. */
const measure = (label: string): number => Math.max(20, [...label].length * 7.8 + 6);
const BASELINE = 14;

/** Dónde va cada rótulo y cada rama, a partir de la notación de corchetes. */
export const heroLayout = (brackets: string): HeroTreeLayout => {
  const layout = layoutTree(parseBrackets(brackets), { config: CONFIG, measure });
  const top = (y: number) => y + BASELINE;
  const edges = layout.nodes.flatMap((node) =>
    node.children.map((child) => ({
      x1: node.x,
      y1: top(node.y) + 6,
      x2: child.x,
      y2: top(child.y) - 14,
      lexical: child.node.isLeaf,
    })),
  );
  const labels = layout.nodes.map((node) => ({
    x: node.x,
    y: top(node.y),
    text: node.node.label,
    leaf: (node.node as TreeNode).isLeaf,
  }));
  return { width: Math.ceil(layout.width), height: Math.ceil(layout.height - CONFIG.nodeHeight + 10), edges, labels };
};

export interface LiveTreeStrings {
  readonly loading: string;
  readonly caption: string;
  readonly automatic: string;
  readonly contraction: string;
  readonly empty: string;
  readonly noVerb: string;
  readonly unsupported: string;
  readonly unavailable: string;
}

const fill = (template: string, holes: Readonly<Record<string, string>>): string =>
  template.replace(/\{(\w+)\}/g, (whole, name: string) => holes[name] ?? whole);

/** Lo que dice la leyenda cuando no hay árbol. */
export const failureText = (error: ChunkError, sentence: string, strings: LiveTreeStrings): string => {
  if (error.code === "empty") return strings.empty;
  if (error.code === "no-verb") return fill(strings.noVerb, { sentence });
  return fill(strings.unsupported, { word: error.word });
};
