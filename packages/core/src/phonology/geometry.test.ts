import { describe, expect, it } from "vitest";
import {
  applyProcess,
  builderSteps,
  checkStep,
  checkTree,
  englishInventory,
  type FeatureTree,
  findByTree,
  flattenTree,
  inventory,
  MANNER_CLASSES,
  PROCESS_EXAMPLES,
  sameTree,
  type Segment,
  spanishInventory,
  treeDifferences,
} from "./index";

const get = (segments: readonly Segment[], ipa: string): Segment => {
  const found = segments.find((segment) => segment.ipa === ipa);
  if (found === undefined) throw new Error(`no está /${ipa}/`);
  return found;
};

const SPANISH = spanishInventory();
const ENGLISH = englishInventory();

describe("flattenTree", () => {
  it("recorre raíz, zona laríngea, nodos con sus dependientes y modo, en ese orden", () => {
    const o = get(SPANISH, "o");
    expect(flattenTree(o.tree).map((slot) => `${slot.key}=${slot.value}`)).toEqual([
      "root.consonantal=-",
      "root.sonorant=+",
      "laryngeal.voice=+",
      "place.labial=node",
      "labial.round=+",
      "place.dorsal=node",
      "dorsal.high=-",
      "dorsal.low=-",
      "dorsal.back=+",
      "manner.continuant=+",
    ]);
  });

  it("solo dibuja los articuladores que intervienen", () => {
    const k = get(SPANISH, "k");
    expect(
      flattenTree(k.tree).filter((slot) => slot.zone === "place" && slot.value === "node"),
    ).toHaveLength(1);
  });
});

describe("treeDifferences", () => {
  it("/p/ → /f/ cambia solo el modo: continuo y estridente", () => {
    expect(treeDifferences(get(SPANISH, "p").tree, get(SPANISH, "f").tree)).toEqual([
      "manner.continuant",
      "manner.strident",
    ]);
  });

  it("un nodo que solo tiene uno de los dos cuenta como diferencia, con sus dependientes", () => {
    const differences = treeDifferences(get(SPANISH, "e").tree, get(SPANISH, "o").tree);
    expect(differences).toContain("place.labial");
    expect(differences).toContain("labial.round");
    expect(differences).toContain("dorsal.back");
    expect(differences).not.toContain("dorsal.high");
  });

  it("dos árboles iguales no tienen diferencias", () => {
    const m = get(SPANISH, "m").tree;
    expect(treeDifferences(m, m)).toEqual([]);
    expect(sameTree(m, { ...m })).toBe(true);
  });
});

describe("checkTree", () => {
  const base: FeatureTree = {
    consonantal: "+",
    sonorant: "-",
    voice: "-",
    place: { coronal: { anterior: "+", distributed: "-" } },
    continuant: "-",
  };

  it("acepta un árbol bien formado", () => {
    expect(checkTree(base)).toEqual([]);
  });

  it("una consonante necesita al menos un articulador", () => {
    expect(checkTree({ ...base, place: {} }).map((p) => p.code)).toContain(
      "consonant-without-place",
    );
  });

  it("una vocal o deslizada necesita el nodo dorsal", () => {
    const vocoid: FeatureTree = {
      consonantal: "-",
      sonorant: "+",
      voice: "+",
      place: { labial: { round: "+" } },
      continuant: "+",
    };
    expect(checkTree(vocoid).map((p) => p.code)).toContain("vocoid-without-dorsal");
  });

  it("[+alto] y [+bajo] a la vez no pueden darse", () => {
    const tree: FeatureTree = { ...base, place: { dorsal: { high: "+", low: "+" } } };
    expect(checkTree(tree).map((p) => p.code)).toContain("high-and-low");
  });

  it("el contorno de [continuo] es de obstruyentes", () => {
    expect(
      checkTree({ ...base, sonorant: "+", voice: "+", continuant: "contour" }).map((p) => p.code),
    ).toContain("contour-on-sonorant");
  });

  it("[estridente] solo en obstruyentes, [+nasal] solo en sonantes", () => {
    const codes = (tree: FeatureTree) => checkTree(tree).map((p) => p.code);
    expect(codes({ ...base, sonorant: "+", voice: "+", strident: "-" })).toContain(
      "strident-on-sonorant",
    );
    expect(codes({ ...base, nasal: "+" })).toContain("nasal-obstruent");
  });

  it("[+lateral] pide el nodo coronal", () => {
    const tree: FeatureTree = {
      ...base,
      sonorant: "+",
      voice: "+",
      place: { dorsal: { high: "+", back: "+" } },
      lateral: "+",
    };
    expect(checkTree(tree).map((p) => p.code)).toContain("lateral-without-coronal");
  });

  it("las sonantes de estas lenguas son sonoras", () => {
    expect(checkTree({ ...base, sonorant: "+" }).map((p) => p.code)).toContain(
      "voiceless-sonorant",
    );
  });
});

describe("inventario del español", () => {
  it("tiene los 24 fonemas del artifact en el subsistema distinguidor no yeísta", () => {
    expect(SPANISH.map((segment) => segment.ipa).join(" ")).toBe(
      "i e a o u p b t d k g f θ s ʝ x t͡ʃ m n ɲ l ʎ ɾ r",
    );
  });

  it("cada árbol está bien formado y cada marca «revisar» apunta a un rasgo del árbol", () => {
    for (const options of [{}, { seseo: true }, { yeismo: true }, { seseo: true, yeismo: true }]) {
      for (const segment of spanishInventory(options)) {
        expect(checkTree(segment.tree), `/${segment.ipa}/`).toEqual([]);
        const keys = flattenTree(segment.tree).map((slot) => slot.key);
        for (const key of segment.review) expect(keys, `/${segment.ipa}/ ${key}`).toContain(key);
      }
    }
  });

  it("no hay dos fonemas con el mismo árbol en ningún subsistema", () => {
    for (const options of [{}, { seseo: true }, { yeismo: true }, { seseo: true, yeismo: true }]) {
      const segments = spanishInventory(options);
      for (const [i, a] of segments.entries()) {
        for (const b of segments.slice(i + 1))
          expect(sameTree(a.tree, b.tree), `/${a.ipa}/ = /${b.ipa}/`).toBe(false);
      }
    }
  });

  it("el seseo quita /θ/ y hace a /s/ [+distribuido]; el yeísmo quita /ʎ/", () => {
    const seseante = spanishInventory({ seseo: true });
    expect(seseante.some((segment) => segment.ipa === "θ")).toBe(false);
    expect(get(seseante, "s").tree.place.coronal?.distributed).toBe("+");
    expect(get(SPANISH, "s").tree.place.coronal?.distributed).toBe("-");
    expect(spanishInventory({ yeismo: true }).some((segment) => segment.ipa === "ʎ")).toBe(false);
  });

  it("conserva los valores de los esquemas del artifact", () => {
    expect(get(SPANISH, "k").tree.place).toEqual({ dorsal: { high: "+", back: "+" } });
    expect(get(SPANISH, "p").tree.place).toEqual({ labial: { round: "-" } });
    expect(get(SPANISH, "t͡ʃ").tree.continuant).toBe("contour");
    expect(get(SPANISH, "ɾ").tree.continuant).toBe("-");
    expect(get(SPANISH, "r").tree.continuant).toBe("+");
    expect(get(SPANISH, "a").tree.place.dorsal).toEqual({ high: "-", low: "+", back: "+" });
    expect(get(SPANISH, "l").tree).toMatchObject({ continuant: "-", lateral: "+" });
    expect(get(SPANISH, "ɾ").tree).toMatchObject({ lateral: "-", nasal: "-" });
  });

  it("las vocales del español no llevan [tenso]", () => {
    for (const segment of SPANISH.filter((s) => s.mannerClass === "vowel")) {
      expect(segment.tree.place.dorsal?.tense).toBeUndefined();
    }
  });
});

describe("inventario del inglés", () => {
  it("tiene 24 consonantes y 11 vocales", () => {
    expect(ENGLISH.filter((s) => s.mannerClass !== "vowel")).toHaveLength(24);
    expect(ENGLISH.filter((s) => s.mannerClass === "vowel")).toHaveLength(11);
  });

  it("cada árbol está bien formado, es único y sus marcas «revisar» existen", () => {
    for (const [i, segment] of ENGLISH.entries()) {
      expect(checkTree(segment.tree), `/${segment.ipa}/`).toEqual([]);
      const keys = flattenTree(segment.tree).map((slot) => slot.key);
      for (const key of segment.review) expect(keys, `/${segment.ipa}/ ${key}`).toContain(key);
      for (const other of ENGLISH.slice(i + 1)) {
        expect(sameTree(segment.tree, other.tree), `/${segment.ipa}/ = /${other.ipa}/`).toBe(false);
      }
    }
  });

  it("[tenso] separa los pares de vocales del inglés", () => {
    expect(treeDifferences(get(ENGLISH, "i").tree, get(ENGLISH, "ɪ").tree)).toEqual([
      "dorsal.tense",
    ]);
    expect(treeDifferences(get(ENGLISH, "u").tree, get(ENGLISH, "ʊ").tree)).toEqual([
      "dorsal.tense",
    ]);
  });

  it("/j/ y /w/ solo se separan de /i/ y /u/ por no especificar [tenso]", () => {
    expect(treeDifferences(get(ENGLISH, "j").tree, get(ENGLISH, "i").tree)).toEqual([
      "dorsal.tense",
    ]);
    expect(treeDifferences(get(ENGLISH, "w").tree, get(ENGLISH, "u").tree)).toEqual([
      "dorsal.tense",
    ]);
  });

  it("/h/ no tiene nodo de lugar y lleva [+glotis extendida]", () => {
    const h = get(ENGLISH, "h");
    expect(h.tree.place).toEqual({});
    expect(h.tree.spreadGlottis).toBe("+");
    expect(h.tree.consonantal).toBe("-");
  });

  it("/θ/ y /ð/ son [−estridente]; /s z ʃ ʒ f v/, [+estridente]", () => {
    for (const ipa of ["θ", "ð"]) expect(get(ENGLISH, ipa).tree.strident).toBe("-");
    for (const ipa of ["s", "z", "ʃ", "ʒ", "f", "v"])
      expect(get(ENGLISH, ipa).tree.strident).toBe("+");
  });
});

describe("inventory", () => {
  it("elige la lengua y pasa las opciones del español", () => {
    expect(inventory("en")).toEqual(ENGLISH);
    expect(inventory("es", { seseo: true })).toEqual(spanishInventory({ seseo: true }));
  });

  it("findByTree encuentra el fonema con ese árbol", () => {
    expect(findByTree(get(SPANISH, "m").tree, SPANISH)?.ipa).toBe("m");
    expect(findByTree({ ...get(SPANISH, "m").tree, voice: "-" }, SPANISH)).toBeUndefined();
  });
});

describe("builderSteps y checkStep", () => {
  it("pregunta raíz, laringe, articuladores, dependientes, clase y modo, en ese orden", () => {
    const steps = builderSteps(get(SPANISH, "o"));
    expect(steps.map((step) => (step.kind === "value" ? step.key : step.kind))).toEqual([
      "root.consonantal",
      "root.sonorant",
      "laryngeal.voice",
      "articulators",
      "labial.round",
      "dorsal.high",
      "dorsal.low",
      "dorsal.back",
      "class",
      "manner.continuant",
    ]);
  });

  it("acepta la respuesta correcta y rechaza la otra", () => {
    const o = get(SPANISH, "o");
    const [consonantal] = builderSteps(o);
    if (consonantal === undefined) throw new Error("sin pasos");
    expect(checkStep(o, consonantal, "-")).toBe(true);
    expect(checkStep(o, consonantal, "+")).toBe(false);
  });

  it("los articuladores se comparan como conjunto", () => {
    const o = get(SPANISH, "o");
    const step = builderSteps(o).find((s) => s.kind === "articulators");
    if (step === undefined) throw new Error("sin paso de articuladores");
    expect(checkStep(o, step, ["dorsal", "labial"])).toBe(true);
    expect(checkStep(o, step, ["labial"])).toBe(false);
    expect(checkStep(o, step, ["labial", "dorsal", "coronal"])).toBe(false);
  });

  it("para /h/ la respuesta correcta es ningún articulador, y pregunta por la glotis", () => {
    const h = get(ENGLISH, "h");
    const steps = builderSteps(h);
    expect(steps.map((step) => (step.kind === "value" ? step.key : step.kind))).toContain(
      "laryngeal.spreadGlottis",
    );
    const step = steps.find((s) => s.kind === "articulators");
    if (step === undefined) throw new Error("sin paso de articuladores");
    expect(checkStep(h, step, [])).toBe(true);
  });

  it("la clase se elige entre las del inventario, y el contorno solo se ofrece a la africada", () => {
    const tch = get(SPANISH, "t͡ʃ");
    const classes = [...new Set(SPANISH.map((s) => s.mannerClass))];
    const steps = builderSteps(tch, classes);
    const cls = steps.find((s) => s.kind === "class");
    expect(cls?.kind === "class" && cls.options).toEqual(
      MANNER_CLASSES.filter((c) => SPANISH.some((s) => s.mannerClass === c)),
    );
    expect(checkStep(tch, cls ?? steps[0]!, "affricate")).toBe(true);
    const continuant = steps.find((s) => s.kind === "value" && s.key === "manner.continuant");
    expect(continuant?.kind === "value" && continuant.options).toEqual(["+", "-", "contour"]);
    const p = builderSteps(get(SPANISH, "p")).find(
      (s) => s.kind === "value" && s.key === "manner.continuant",
    );
    expect(p?.kind === "value" && p.options).toEqual(["+", "-"]);
  });
});

describe("procesos", () => {
  it("la propagación del nodo de lugar cambia todo el lugar de una vez y nada más", () => {
    const n = get(SPANISH, "n").tree;
    const out = applyProcess("spread-place", n, get(SPANISH, "b").tree);
    expect(sameTree(out, get(SPANISH, "m").tree)).toBe(true);
    expect(out.nasal).toBe("+");
  });

  it("/n/ ante /g/ da el árbol de [ŋ], que el inglés tiene como fonema", () => {
    const out = applyProcess("spread-place", get(SPANISH, "n").tree, get(SPANISH, "g").tree);
    expect(findByTree(out, ENGLISH)?.ipa).toBe("ŋ");
  });

  it("la propagación laríngea copia la sonoridad y deja el lugar", () => {
    const z = get(ENGLISH, "z").tree;
    const out = applyProcess("spread-laryngeal", z, get(ENGLISH, "t").tree);
    expect(findByTree(out, ENGLISH)?.ipa).toBe("s");
    expect(out.place).toEqual(z.place);
  });

  it("cada ejemplo de proceso da la salida que anuncia", () => {
    expect(PROCESS_EXAMPLES.length).toBeGreaterThanOrEqual(6);
    for (const example of PROCESS_EXAMPLES) {
      const segments = inventory(example.language);
      const out = applyProcess(
        example.kind,
        get(segments, example.target).tree,
        get(segments, example.trigger).tree,
      );
      const found = findByTree(out, [...segments, ...SPANISH, ...ENGLISH]);
      expect(found?.ipa, example.id).toBe(example.output);
    }
  });
});
