import { englishInventory, flattenTree, spanishInventory } from "@lingualab/core";
import { describe, expect, it } from "vitest";
import { geometryPayload } from "../../data/geometry/payload";
import {
  type DisplaySlot,
  estimateWidth,
  generalSlots,
  type LayoutLabel,
  layoutTree,
  type TreeLayoutOptions,
} from "./layout";

const optionsFor = (locale: "es" | "en"): TreeLayoutOptions => {
  const payload = geometryPayload(locale);
  return {
    name: (feature) => payload.features[feature as keyof typeof payload.features]?.name ?? feature,
    tags: locale === "es" ? { laryngeal: "ZL", place: "ZA" } : { laryngeal: "LZ", place: "PZ" },
    placeholders: { place: "[ ? ]", manner: "[ ? ]" },
  };
};

const labels = (slots: readonly DisplaySlot[], options: TreeLayoutOptions): LayoutLabel[] =>
  layoutTree(slots, options).items.filter((item): item is LayoutLabel => item.kind === "label");

const extent = (item: LayoutLabel): [number, number] => {
  const width = estimateWidth(item.text, item.size);
  return item.anchor === "middle" ? [item.x - width / 2, item.x + width / 2] : [item.x, item.x + width];
};

const CASES: [string, readonly DisplaySlot[]][] = [
  ["esquema general", generalSlots()],
  ...[...spanishInventory(), ...englishInventory()].map(
    (segment): [string, readonly DisplaySlot[]] => [`/${segment.ipa}/`, flattenTree(segment.tree)],
  ),
];

describe("layoutTree", () => {
  for (const locale of ["es", "en"] as const) {
    it(`ningún rótulo se monta sobre otro ni se sale del dibujo (${locale})`, () => {
      const options = optionsFor(locale);
      for (const [name, slots] of CASES) {
        const layout = layoutTree(slots, options);
        const all = labels(slots, options);
        for (const item of all) {
          const [from, to] = extent(item);
          expect(from, `${name}: ${item.text}`).toBeGreaterThanOrEqual(0);
          expect(to, `${name}: ${item.text}`).toBeLessThanOrEqual(layout.width);
        }
        for (const [i, a] of all.entries()) {
          for (const b of all.slice(i + 1)) {
            if (a.y !== b.y) continue;
            const [a0, a1] = extent(a);
            const [b0, b1] = extent(b);
            expect(a1 <= b0 || b1 <= a0, `${name}: «${a.text}» pisa «${b.text}»`).toBe(true);
          }
        }
      }
    });
  }

  it("dibuja cada punto del árbol una vez, con su valor", () => {
    const [o] = spanishInventory().filter((segment) => segment.ipa === "o");
    if (o === undefined) throw new Error("sin /o/");
    const slots = flattenTree(o.tree);
    const drawn = labels(slots, optionsFor("es"));
    for (const slot of slots) expect(drawn.filter((item) => item.key === slot.key)).toHaveLength(1);
    expect(drawn.map((item) => item.text)).toContain("[+redondeado]");
    expect(drawn.map((item) => item.text)).toContain("−consonante");
  });

  it("oculto, no deja ver ningún valor salvo los revelados", () => {
    const [p] = spanishInventory().filter((segment) => segment.ipa === "p");
    if (p === undefined) throw new Error("sin /p/");
    const slots = flattenTree(p.tree);
    const drawn = labels(slots, { ...optionsFor("es"), hidden: true, revealed: new Set(["root.consonantal"]) });
    const values = drawn.filter((item) => item.key !== undefined && !item.key.startsWith("place."));
    expect(values.find((item) => item.key === "root.consonantal")?.text).toBe("+consonante");
    for (const item of values.filter((v) => v.key !== "root.consonantal")) {
      expect(item.text, item.key).toMatch(/\?/);
      expect(item.state).toBe("hidden");
    }
  });

  it("el contorno se escribe con los dos valores", () => {
    const [tch] = spanishInventory().filter((segment) => segment.ipa === "t͡ʃ");
    if (tch === undefined) throw new Error("sin /t͡ʃ/");
    expect(labels(flattenTree(tch.tree), optionsFor("es")).map((item) => item.text)).toContain(
      "[−continuo, +continuo]",
    );
  });

  it("marca las diferencias y, en el esquema general, las partes pulsables", () => {
    const slots = generalSlots();
    const drawn = labels(slots, { ...optionsFor("es"), parts: true, selected: "root", differences: new Set(["manner.nasal"]) });
    expect(drawn.find((item) => item.key === "manner.nasal")?.state).toBe("diff");
    expect(drawn.filter((item) => item.part === "root").every((item) => item.state === "selected")).toBe(true);
    expect(new Set(drawn.map((item) => item.part).filter(Boolean))).toContain("dorsal");
  });

  it("sin la zona articulatoria ni el modo construidos, deja marcadores en su lugar", () => {
    const [k] = spanishInventory().filter((segment) => segment.ipa === "k");
    if (k === undefined) throw new Error("sin /k/");
    const drawn = labels(flattenTree(k.tree), { ...optionsFor("es"), hidden: true, showPlace: false, showManner: false });
    expect(drawn.some((item) => item.key === "place.dorsal")).toBe(false);
    expect(drawn.some((item) => item.key?.startsWith("manner."))).toBe(false);
    expect(drawn.filter((item) => item.text === "[ ? ]")).toHaveLength(2);
  });
});
