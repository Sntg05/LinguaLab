import { builderSteps, englishInventory, spanishInventory } from "@lingualab/core";
import { describe, expect, it } from "vitest";
import {
  answerBuilder,
  builderView,
  comparisonRows,
  featureExamples,
  fillKeys,
  makeGuess,
  nextSegment,
  scoreFill,
  startBuilder,
  togglePicked,
} from "./rules";

const ES = spanishInventory();
const EN = englishInventory();
const get = (ipa: string, segments = ES) => {
  const found = segments.find((segment) => segment.ipa === ipa);
  if (found === undefined) throw new Error(ipa);
  return found;
};

/** Un azar fijo: la misma secuencia en cada corrida. */
const seeded = (seed: number) => {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 2 ** 32;
    return state / 2 ** 32;
  };
};

describe("featureExamples", () => {
  it("lista los fonemas con + y con − de un rasgo, y los portadores de un nodo", () => {
    const nasal = featureExamples(ES, "nasal");
    expect(nasal.plus).toEqual(["m", "n", "ɲ"]);
    expect(nasal.minus).toEqual(["ɾ", "r"]);
    expect(featureExamples(ES, "labial").carriers).toEqual(["o", "u", "p", "b", "f", "m"]);
    expect(featureExamples(ES, "tense").plus).toEqual([]);
    expect(featureExamples(EN, "tense").plus).toEqual(["i", "e", "o", "u"]);
  });
});

describe("comparisonRows", () => {
  it("une los puntos de los dos árboles y marca los que cambian", () => {
    const rows = comparisonRows([get("p").tree, get("f").tree]);
    expect(rows.filter((row) => row.differs).map((row) => row.key)).toEqual(["manner.continuant", "manner.strident"]);
    expect(rows.find((row) => row.key === "manner.strident")?.cells).toEqual(["", "+"]);
    expect(rows.find((row) => row.key === "place.labial")?.cells).toEqual(["✓", "✓"]);
  });

  it("con un solo árbol no marca diferencias y escribe el contorno", () => {
    const rows = comparisonRows([get("t͡ʃ").tree]);
    expect(rows.every((row) => !row.differs)).toBe(true);
    expect(rows.find((row) => row.key === "manner.continuant")?.cells).toEqual(["−,+"]);
  });
});

describe("constructor", () => {
  const o = get("o");
  const steps = builderSteps(o);

  it("avanza con la respuesta correcta y cuenta los errores sin avanzar", () => {
    let state = startBuilder("o");
    state = answerBuilder(state, o, steps, "+");
    expect(state).toMatchObject({ step: 0, errors: 1, last: { ok: false } });
    state = answerBuilder(state, o, steps, "-");
    expect(state).toMatchObject({ step: 1, errors: 1, last: { ok: true } });
  });

  it("revela lo respondido y muestra el lugar solo después de elegir los articuladores", () => {
    let state = startBuilder("o");
    for (const answer of ["-", "+", "+"]) state = answerBuilder(state, o, steps, answer);
    let view = builderView(state, o, steps);
    expect(view.showPlace).toBe(false);
    expect([...view.revealed]).toEqual(["root.consonantal", "root.sonorant", "laryngeal.voice"]);
    state = togglePicked(togglePicked(state, "dorsal"), "labial");
    expect(state.picked).toEqual(["labial", "dorsal"]);
    state = answerBuilder(state, o, steps, state.picked);
    view = builderView(state, o, steps);
    expect(view.showPlace).toBe(true);
    expect(view.revealed.has("place.labial")).toBe(true);
    expect(view.now).toBe("labial.round");
    expect(view.showManner).toBe(false);
  });

  it("al terminar no oculta nada", () => {
    let state = startBuilder("o");
    for (const step of steps) {
      const answer =
        step.kind === "articulators" ? (["labial", "dorsal"] as const) : step.kind === "class" ? "vowel" : null;
      const value = answer ?? (step.kind === "value" ? (step.key === "root.consonantal" ? "-" : step.key.endsWith(".high") || step.key.endsWith(".low") ? "-" : "+") : "");
      state = answerBuilder(state, o, steps, value);
    }
    expect(builderView(state, o, steps)).toMatchObject({ finished: true, showPlace: true, showManner: true });
  });

  it("propone el siguiente fonema sin construir", () => {
    expect(nextSegment(ES, "e", [])).toBe("a");
    expect(nextSegment(ES, "e", ["a", "o"])).toBe("u");
    expect(nextSegment(ES, "r", [])).toBe("i");
  });
});

describe("práctica", () => {
  it("puntúa cada valor del árbol", () => {
    const p = get("p");
    const keys = fillKeys(p);
    expect(keys.map((slot) => slot.key)).not.toContain("place.labial");
    const answers = new Map(keys.map((slot) => [slot.key, slot.value]));
    answers.set("laryngeal.voice", "+");
    const score = scoreFill(p, answers);
    expect(score).toMatchObject({ ok: keys.length - 1, total: keys.length });
    expect(score.marks.get("laryngeal.voice")).toBe("wrong");
  });

  it("arma cuatro opciones distintas con el fonema y dos de su clase", () => {
    for (let seed = 1; seed < 40; seed += 1) {
      const guess = makeGuess(EN, seeded(seed));
      expect(new Set(guess.options).size).toBe(4);
      expect(guess.options).toContain(guess.target);
      const target = EN.find((segment) => segment.id === guess.target);
      const sameClass = guess.options.filter(
        (id) => id !== guess.target && EN.find((segment) => segment.id === id)?.mannerClass === target?.mannerClass,
      );
      const available = EN.filter((s) => s.id !== target?.id && s.mannerClass === target?.mannerClass).length;
      expect(sameClass.length).toBeGreaterThanOrEqual(Math.min(2, available));
    }
  });

  it("con el mismo azar da el mismo ejercicio", () => {
    expect(makeGuess(ES, seeded(7))).toEqual(makeGuess(ES, seeded(7)));
  });
});
