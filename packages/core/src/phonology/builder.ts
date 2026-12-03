/**
 * Los pasos de «Construye el árbol»: una pregunta por punto del árbol, en el
 * orden en que se dibuja a mano (raíz, laringe, articuladores, sus dependientes,
 * la clase de modo y los rasgos de modo).
 *
 * La clase de modo no es un rasgo: es la pregunta que el estudiante ya sabe
 * responder («es una fricativa») y la que decide qué rasgos de modo lleva. Por
 * eso va antes de ellos.
 */
import {
  type Articulator,
  articulatorsOf,
  type ContinuantValue,
  type FeatureName,
  flattenTree,
} from "./geometry";
import { MANNER_CLASSES, type MannerClass, type Segment } from "./inventories";

export type BuilderStep =
  | {
      readonly kind: "value";
      readonly key: string;
      readonly feature: FeatureName;
      readonly node?: Articulator;
      readonly options: readonly ContinuantValue[];
    }
  | { readonly kind: "articulators" }
  | { readonly kind: "class"; readonly options: readonly MannerClass[] };

export type BuilderAnswer = string | readonly Articulator[];

/**
 * Los pasos para construir `segment`. `classes` son las clases que se ofrecen
 * (las del inventario en uso); por omisión, todas.
 */
export const builderSteps = (
  segment: Segment,
  classes: readonly MannerClass[] = MANNER_CLASSES,
): BuilderStep[] => {
  const steps: BuilderStep[] = [];
  const slots = flattenTree(segment.tree);
  const valueStep = (key: string): BuilderStep | null => {
    const slot = slots.find((candidate) => candidate.key === key);
    if (slot === undefined || slot.value === "node" || slot.feature === "labial") return null;
    const contour = segment.mannerClass === "affricate" && slot.feature === "continuant";
    const step: BuilderStep = {
      kind: "value",
      key: slot.key,
      feature: slot.feature as FeatureName,
      options: contour ? ["+", "-", "contour"] : ["+", "-"],
      ...(slot.node === undefined ? {} : { node: slot.node }),
    };
    return step;
  };
  const push = (step: BuilderStep | null): void => {
    if (step !== null) steps.push(step);
  };

  for (const slot of slots.filter((s) => s.zone === "root" || s.zone === "laryngeal"))
    push(valueStep(slot.key));
  steps.push({ kind: "articulators" });
  for (const slot of slots.filter((s) => s.zone === "place" && s.value !== "node"))
    push(valueStep(slot.key));
  steps.push({
    kind: "class",
    options: MANNER_CLASSES.filter((option) => classes.includes(option)),
  });
  for (const slot of slots.filter((s) => s.zone === "manner")) push(valueStep(slot.key));
  return steps;
};

/** La respuesta correcta de un paso, para comparar y para mostrarla. */
export const expectedAnswer = (segment: Segment, step: BuilderStep): BuilderAnswer => {
  if (step.kind === "articulators") return articulatorsOf(segment.tree);
  if (step.kind === "class") return segment.mannerClass;
  const slot = flattenTree(segment.tree).find((candidate) => candidate.key === step.key);
  return slot === undefined ? "" : slot.value;
};

export const checkStep = (segment: Segment, step: BuilderStep, answer: BuilderAnswer): boolean => {
  const expected = expectedAnswer(segment, step);
  if (typeof expected === "string" || typeof answer === "string") return expected === answer;
  return (
    expected.length === answer.length &&
    expected.every((articulator) => answer.includes(articulator))
  );
};
