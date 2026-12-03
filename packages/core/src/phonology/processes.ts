/**
 * Procesos fonológicos como operaciones sobre el árbol.
 *
 * Es lo que la geometría de rasgos explica y una matriz plana no: cuando una
 * nasal toma el lugar de la consonante siguiente, cambian a la vez todos los
 * rasgos de lugar, porque se propaga un **nodo** (Clements 1985). Aquí hay dos
 * operaciones, las dos de propagación con desasociación del valor anterior:
 *
 * - `spread-place`: el segmento afectado pierde su zona articulatoria y se asocia
 *   a la del desencadenante (asimilación de lugar);
 * - `spread-laryngeal`: lo mismo con la zona laríngea (asimilación de
 *   sonoridad).
 *
 * El resto del árbol del segmento afectado no cambia: eso es lo que muestra la
 * página al comparar el antes y el después.
 */
import { type FeatureTree, sameTree } from "./geometry";
import type { InventoryLanguage, Segment } from "./inventories";

export type ProcessKind = "spread-place" | "spread-laryngeal";

export const applyProcess = (
  kind: ProcessKind,
  target: FeatureTree,
  trigger: FeatureTree,
): FeatureTree => {
  if (kind === "spread-place") return { ...target, place: trigger.place };
  const { spreadGlottis: _dropped, ...rest } = target;
  return trigger.spreadGlottis === undefined
    ? { ...rest, voice: trigger.voice }
    : { ...rest, voice: trigger.voice, spreadGlottis: trigger.spreadGlottis };
};

export const findByTree = (tree: FeatureTree, segments: readonly Segment[]): Segment | undefined =>
  segments.find((segment) => sameTree(segment.tree, tree));

export interface ProcessExample {
  readonly id: string;
  readonly language: InventoryLanguage;
  readonly kind: ProcessKind;
  /** `ipa` del segmento afectado y del desencadenante, en el inventario de `language`. */
  readonly target: string;
  readonly trigger: string;
  /** `ipa` del resultado: un fonema de alguna de las dos lenguas (prueba en `geometry.test.ts`). */
  readonly output: string;
  /** Si el desencadenante va antes del segmento afectado en la palabra (asimilación progresiva). */
  readonly triggerFirst: boolean;
  /** La forma escrita y las transcripciones, sin acento ni sílabas: solo lo que cambia. */
  readonly word: string;
  readonly before: string;
  readonly after: string;
}

/**
 * Ejemplos de manual de las dos lenguas. Cada salida se calcula y se compara
 * con un fonema real en la prueba: si un árbol del inventario cambia y el
 * ejemplo deja de cuadrar, la prueba lo dice.
 */
export const PROCESS_EXAMPLES: readonly ProcessExample[] = [
  {
    id: "es-un-beso",
    triggerFirst: false,
    language: "es",
    kind: "spread-place",
    target: "n",
    trigger: "b",
    output: "m",
    word: "un beso",
    before: "/un beso/",
    after: "[um beso]",
  },
  {
    id: "es-un-gato",
    triggerFirst: false,
    language: "es",
    kind: "spread-place",
    target: "n",
    trigger: "g",
    output: "ŋ",
    word: "un gato",
    before: "/un gato/",
    after: "[uŋ gato]",
  },
  {
    id: "es-mismo",
    triggerFirst: false,
    language: "es",
    kind: "spread-laryngeal",
    target: "s",
    trigger: "m",
    output: "z",
    word: "mismo",
    before: "/mismo/",
    after: "[mizmo]",
  },
  {
    id: "en-impossible",
    triggerFirst: false,
    language: "en",
    kind: "spread-place",
    target: "n",
    trigger: "p",
    output: "m",
    word: "in- + possible",
    before: "/ɪn-pɑsəbəl/",
    after: "[ɪmpɑsəbəl]",
  },
  {
    id: "en-ten-cats",
    triggerFirst: false,
    language: "en",
    kind: "spread-place",
    target: "n",
    trigger: "k",
    output: "ŋ",
    word: "ten cats",
    before: "/tɛn kæts/",
    after: "[tɛŋ kæts]",
  },
  {
    id: "en-cats",
    triggerFirst: true,
    language: "en",
    kind: "spread-laryngeal",
    target: "z",
    trigger: "t",
    output: "s",
    word: "cat + -s",
    before: "/kæt-z/",
    after: "[kæts]",
  },
  {
    id: "en-kissed",
    triggerFirst: true,
    language: "en",
    kind: "spread-laryngeal",
    target: "d",
    trigger: "s",
    output: "t",
    word: "kiss + -ed",
    before: "/kɪs-d/",
    after: "[kɪst]",
  },
];
