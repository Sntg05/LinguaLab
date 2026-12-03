/* ============================================================
   LinguaLab — geometría de rasgos: reglas de la página

   Lo que la página calcula a partir de los inventarios del núcleo, sin DOM:
   los fonemas que llevan cada rasgo (glosario y pistas), la tabla que compara
   dos árboles, el estado del constructor y los ejercicios. Todo con prueba en
   `rules.test.ts`.
   ============================================================ */

import {
  type Articulator,
  ARTICULATORS,
  type BuilderAnswer,
  type BuilderStep,
  checkStep,
  type FeatureTree,
  flattenTree,
  type Segment,
} from "@lingualab/core";

const MINUS = "−";

/** Los fonemas que llevan un rasgo con + y con −, o, si es un nodo, los que lo llevan. */
export const featureExamples = (
  segments: readonly Segment[],
  feature: string,
): { plus: string[]; minus: string[]; carriers: string[] } => {
  if ((ARTICULATORS as readonly string[]).includes(feature)) {
    const node = feature as Articulator;
    return { plus: [], minus: [], carriers: segments.filter((s) => s.tree.place[node] !== undefined).map((s) => s.ipa) };
  }
  const valueIn = (segment: Segment) => flattenTree(segment.tree).find((slot) => slot.feature === feature)?.value;
  return {
    plus: segments.filter((segment) => valueIn(segment) === "+").map((segment) => segment.ipa),
    minus: segments.filter((segment) => valueIn(segment) === "-").map((segment) => segment.ipa),
    carriers: [],
  };
};

/** Un valor como se escribe en una tabla. */
export const cellText = (value: string | undefined): string => {
  if (value === undefined) return "";
  if (value === "node") return "✓";
  if (value === "contour") return `${MINUS},+`;
  return value === "-" ? MINUS : value;
};

export interface ComparisonRow {
  readonly key: string;
  readonly feature: string;
  readonly isNode: boolean;
  readonly cells: readonly string[];
  readonly differs: boolean;
}

/** Las filas de la tabla: cada punto de cualquiera de los árboles, en el orden del primero. */
export const comparisonRows = (trees: readonly FeatureTree[]): ComparisonRow[] => {
  const flat = trees.map((tree) => flattenTree(tree));
  const order: { key: string; feature: string; isNode: boolean }[] = [];
  for (const slots of flat) {
    for (const slot of slots) {
      if (!order.some((row) => row.key === slot.key)) {
        order.push({ key: slot.key, feature: slot.feature, isNode: slot.value === "node" });
      }
    }
  }
  return order.map((row) => {
    const values = flat.map((slots) => slots.find((slot) => slot.key === row.key)?.value);
    return {
      ...row,
      cells: values.map(cellText),
      differs: trees.length > 1 && values.some((value) => value !== values[0]),
    };
  });
};

/* ---------------------------------------------------------------
   Constructor
   --------------------------------------------------------------- */

export interface BuilderState {
  readonly segmentId: string;
  readonly step: number;
  readonly errors: number;
  readonly picked: readonly Articulator[];
  /** El resultado de la última respuesta, para el mensaje. */
  readonly last: { readonly ok: boolean; readonly step: BuilderStep; readonly answer: BuilderAnswer } | null;
}

export const startBuilder = (segmentId: string): BuilderState => ({
  segmentId,
  step: 0,
  errors: 0,
  picked: [],
  last: null,
});

export const togglePicked = (state: BuilderState, articulator: Articulator): BuilderState => ({
  ...state,
  picked: state.picked.includes(articulator)
    ? state.picked.filter((item) => item !== articulator)
    : ARTICULATORS.filter((item) => item === articulator || state.picked.includes(item)),
  last: null,
});

export const answerBuilder = (
  state: BuilderState,
  segment: Segment,
  steps: readonly BuilderStep[],
  answer: BuilderAnswer,
): BuilderState => {
  const step = steps[state.step];
  if (step === undefined) return state;
  const ok = checkStep(segment, step, answer);
  return ok
    ? { ...state, step: state.step + 1, picked: [], last: { ok, step, answer } }
    : { ...state, errors: state.errors + 1, last: { ok, step, answer } };
};

export interface BuilderView {
  readonly finished: boolean;
  readonly revealed: ReadonlySet<string>;
  readonly now?: string;
  readonly showPlace: boolean;
  readonly showManner: boolean;
}

export const builderView = (state: BuilderState, segment: Segment, steps: readonly BuilderStep[]): BuilderView => {
  const finished = state.step >= steps.length;
  const passed = (kind: "articulators" | "class") => {
    const index = steps.findIndex((step) => step.kind === kind);
    return finished || (index >= 0 && state.step > index);
  };
  const revealed = new Set<string>();
  steps.slice(0, state.step).forEach((step) => {
    if (step.kind === "value") revealed.add(step.key);
  });
  if (passed("articulators")) {
    for (const node of ARTICULATORS) if (segment.tree.place[node] !== undefined) revealed.add(`place.${node}`);
  }
  const current = steps[state.step];
  return {
    finished,
    revealed,
    ...(current?.kind === "value" ? { now: current.key } : {}),
    showPlace: passed("articulators"),
    showManner: passed("class"),
  };
};

/** El siguiente fonema sin construir después de `current`, o el siguiente a secas. */
export const nextSegment = (segments: readonly Segment[], current: string, done: readonly string[]): string => {
  const index = segments.findIndex((segment) => segment.id === current);
  const rotated = [...segments.slice(index + 1), ...segments.slice(0, index + 1)];
  return (rotated.find((segment) => !done.includes(segment.id)) ?? rotated[0] ?? segments[0])?.id ?? current;
};

/* ---------------------------------------------------------------
   Práctica
   --------------------------------------------------------------- */

/** Los puntos que el estudiante rellena: todos menos los nodos, que se dan dibujados. */
export const fillKeys = (segment: Segment): { key: string; feature: string; value: string }[] =>
  flattenTree(segment.tree)
    .filter((slot) => slot.value !== "node")
    .map((slot) => ({ key: slot.key, feature: slot.feature, value: slot.value }));

export const scoreFill = (
  segment: Segment,
  answers: ReadonlyMap<string, string>,
): { marks: Map<string, "good" | "wrong">; ok: number; total: number } => {
  const keys = fillKeys(segment);
  const marks = new Map<string, "good" | "wrong">();
  for (const slot of keys) marks.set(slot.key, answers.get(slot.key) === slot.value ? "good" : "wrong");
  return { marks, ok: [...marks.values()].filter((mark) => mark === "good").length, total: keys.length };
};

/** Barajado de Fisher y Yates con el azar que se le pase (las pruebas pasan uno fijo). */
const shuffle = <T>(items: readonly T[], random: () => number): T[] => {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
};

/**
 * Un ejercicio de «¿qué fonema es?»: el fonema y cuatro opciones. Dos de las
 * distractoras son de la misma clase, porque distinguir /p/ de /i/ no enseña
 * nada; distinguir /p/ de /b/ sí.
 */
export const makeGuess = (
  segments: readonly Segment[],
  random: () => number,
): { target: string; options: string[] } => {
  const target = segments[Math.floor(random() * segments.length)] ?? segments[0];
  if (target === undefined) return { target: "", options: [] };
  const others = segments.filter((segment) => segment.id !== target.id);
  const same = shuffle(
    others.filter((segment) => segment.mannerClass === target.mannerClass),
    random,
  ).slice(0, 2);
  const rest = shuffle(
    others.filter((segment) => !same.includes(segment)),
    random,
  ).slice(0, 3 - same.length);
  return { target: target.id, options: shuffle([target, ...same, ...rest], random).map((segment) => segment.id) };
};
