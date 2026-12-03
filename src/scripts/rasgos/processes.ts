/* ============================================================
   LinguaLab — geometría de rasgos: «Procesos»

   Cada ejemplo del núcleo (`PROCESS_EXAMPLES`) se dibuja como propagación y
   desasociación de un nodo, y debajo se comparan el árbol de antes y el de
   después: muchos rasgos cambian, pero en el árbol es un solo enlace.
   ============================================================ */

import {
  applyProcess,
  englishInventory,
  findByTree,
  inventory,
  PROCESS_EXAMPLES,
  spanishInventory,
  treeDifferences,
} from "@lingualab/core";
import { featureName, type GeoContext, need, segmentSvg } from "./context";
import { el, paintTree } from "./dom";
import { layoutProcess } from "./process-layout";

export const createProcessesSection = (ctx: GeoContext): { render(): void } => {
  const select = need<HTMLSelectElement>(ctx.root, "[data-geo-process]");
  const diagram = need<HTMLElement>(ctx.root, "[data-geo-process-diagram]");
  const card = need<HTMLElement>(ctx.root, "[data-geo-process-card]");
  const trees = need<HTMLElement>(ctx.root, "[data-geo-process-trees]");

  const render = (): void => {
    const example = PROCESS_EXAMPLES.find((candidate) => candidate.id === select.value) ?? PROCESS_EXAMPLES[0];
    if (example === undefined) return;
    const segments = inventory(example.language);
    const target = segments.find((segment) => segment.ipa === example.target);
    const trigger = segments.find((segment) => segment.ipa === example.trigger);
    if (target === undefined || trigger === undefined) return;
    const kind = ctx.payload.processKinds[example.kind];
    const options = {
      name: (feature: string) => featureName(ctx, feature),
      tags: { laryngeal: ctx.strings.text("geo.tags.laryngeal"), place: ctx.strings.text("geo.tags.place") },
      root: ctx.strings.text("geo.proc.root"),
    };
    diagram.replaceChildren(
      paintTree(layoutProcess(example.kind, target, trigger, example.triggerFirst, options), {
        label: ctx.strings.format("geo.proc.diagram", { name: kind.name, word: example.word }),
      }),
    );

    const output = applyProcess(example.kind, target.tree, trigger.tree);
    const found = findByTree(output, [...segments, ...spanishInventory(), ...englishInventory()]);
    const outputIpa = found?.ipa ?? example.output;
    const differences = treeDifferences(target.tree, output);
    card.replaceChildren(
      el("h3", {}, kind.name),
      el("p", { class: "geo-transcription" }, el("span", { class: "geo-word" }, example.word), " ", el("span", { class: "ipa" }, `${example.before} → ${example.after}`)),
      el("p", {}, ctx.payload.processes[example.id] ?? ""),
      el("p", { class: "geo-muted" }, kind.rule),
      el(
        "p",
        { class: "geo-feedback geo-feedback--ok" },
        el("strong", {}, ctx.strings.format("geo.proc.output", { ipa: outputIpa })),
        " ",
        ctx.strings.format("geo.proc.changed", { n: differences.filter((key) => !key.startsWith("place.")).length }),
      ),
    );
    const marked = new Set(differences);
    trees.replaceChildren(
      el("figure", { class: "geo-figure" }, segmentSvg(ctx, target.tree, target.ipa), el("figcaption", { class: "geo-caption" }, ctx.strings.format("geo.proc.before", { ipa: target.ipa }))),
      el(
        "figure",
        { class: "geo-figure" },
        segmentSvg(ctx, output, outputIpa, { differences: marked, title: `[${outputIpa}]` }),
        el("figcaption", { class: "geo-caption" }, ctx.strings.format("geo.proc.after", { ipa: outputIpa })),
      ),
    );
  };

  select.addEventListener("change", render);
  return { render };
};
