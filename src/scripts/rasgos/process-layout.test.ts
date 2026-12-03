import { inventory, PROCESS_EXAMPLES } from "@lingualab/core";
import { describe, expect, it } from "vitest";
import type { LayoutLabel, LayoutLine } from "./layout";
import { layoutProcess } from "./process-layout";

const OPTIONS = { name: (feature: string) => feature, tags: { laryngeal: "ZL", place: "ZA" }, root: "raíz" };

const setup = (id: string) => {
  const example = PROCESS_EXAMPLES.find((candidate) => candidate.id === id);
  if (example === undefined) throw new Error(id);
  const segments = inventory(example.language);
  const find = (ipa: string) => {
    const segment = segments.find((candidate) => candidate.ipa === ipa);
    if (segment === undefined) throw new Error(ipa);
    return segment;
  };
  return layoutProcess(example.kind, find(example.target), find(example.trigger), example.triggerFirst, OPTIONS);
};

describe("layoutProcess", () => {
  it("un beso: la /n/ se asocia al [labial] de la /b/ y suelta su [coronal]", () => {
    const layout = setup("es-un-beso");
    const lines = layout.items.filter((item): item is LayoutLine => item.kind === "line");
    const labels = layout.items.filter((item): item is LayoutLabel => item.kind === "label");
    expect(lines.filter((line) => line.tone === "spread")).toHaveLength(1);
    expect(labels.filter((label) => label.state === "faded").map((label) => label.text)).toEqual([
      "[coronal]",
      "[+anterior]",
      "[−distributed]",
    ]);
    // El corte «=»: dos trazos cortos sobre el enlace que se pierde.
    expect(lines.filter((line) => line.tone === "cut")).toHaveLength(2);
  });

  it("en la asimilación progresiva el desencadenante va a la izquierda", () => {
    const layout = setup("en-cats");
    const titles = layout.items
      .filter((item): item is LayoutLabel => item.kind === "label" && item.text.startsWith("/"))
      .sort((a, b) => a.x - b.x)
      .map((label) => label.text);
    expect(titles).toEqual(["/t/", "/z/"]);
    const faded = layout.items.filter((item): item is LayoutLabel => item.kind === "label" && item.state === "faded");
    expect(faded.map((label) => label.text)).toEqual(["[+voice]"]);
  });
});
