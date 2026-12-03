/* ============================================================
   LinguaLab — geometría de rasgos: «Construye»

   Una pregunta por punto del árbol (`builderSteps` del núcleo); el árbol se
   revela a medida que se responde. Cada error explica el rasgo con su
   definición, y la pista da los fonemas que lo llevan con + y con −.
   ============================================================ */

import {
  type Articulator,
  ARTICULATORS,
  type BuilderStep,
  builderSteps,
  type Segment,
} from "@lingualab/core";
import {
  classesOf,
  currentSegments,
  featureName,
  type GeoContext,
  need,
  notesList,
  renderPicker,
  segmentSvg,
  segmentText,
} from "./context";
import { el } from "./dom";
import { valueText } from "./layout";
import { answerBuilder, type BuilderState, builderView, featureExamples, nextSegment, startBuilder, togglePicked } from "./rules";

export const createBuildSection = (ctx: GeoContext): { render(): void } => {
  const picker = need<HTMLElement>(ctx.root, "[data-geo-build-picker]");
  const figure = need<HTMLElement>(ctx.root, "[data-geo-build-tree]");
  const caption = need<HTMLElement>(ctx.root, "[data-geo-build-caption]");
  const card = need<HTMLElement>(ctx.root, "[data-geo-build-card]");
  let state: BuilderState = startBuilder(ctx.prefs().language === "es" ? "e" : "i");

  const names = (nodes: readonly Articulator[]) => nodes.map((node) => `[${featureName(ctx, node)}]`).join(" + ");
  const shown = (step: BuilderStep, value: string): string => {
    if (step.kind !== "value") return value;
    const slot = { key: step.key, zone: "manner" as const, feature: step.feature, value: value as "+" | "-" | "contour" };
    return valueText(slot, featureName(ctx, step.feature), false);
  };

  const message = (segment: Segment): HTMLElement | null => {
    const last = state.last;
    if (last === null) return null;
    const language = ctx.prefs().language;
    const text = segmentText(ctx, language, segment.id);
    const s = ctx.strings;
    const parts: (string | HTMLElement)[] = [el("strong", {}, s.text(last.ok ? "geo.build.correct" : "geo.build.wrong")), " "];
    const step = last.step;
    if (last.ok) {
      if (step.kind === "articulators") {
        const nodes = ARTICULATORS.filter((node) => segment.tree.place[node] !== undefined);
        parts.push(
          nodes.length === 0
            ? s.format("geo.build.okNone", { ipa: segment.ipa })
            : s.format("geo.build.okNodes", { ipa: segment.ipa, nodes: names(nodes) }),
        );
      } else if (step.kind === "class") {
        const plural = ctx.payload.classes[segment.mannerClass].plural;
        parts.push(
          s.format("geo.build.okClass", {
            plural: ctx.locale === "es" ? plural.toLocaleLowerCase("es") : plural,
            manner: ctx.payload.classes[segment.mannerClass].manner,
          }),
        );
      } else {
        parts.push(s.format("geo.build.okValue", { value: shown(step, String(last.answer)) }));
        if (segment.review.includes(step.key)) {
          const name = featureName(ctx, step.feature);
          const reviews = text.notes.filter((note) => note.kind === "review");
          const note = reviews.find((candidate) => candidate.text.includes(name)) ?? reviews[0];
          if (note !== undefined) parts.push(notesList(ctx, [note]));
        }
      }
    } else if (step.kind === "articulators") {
      parts.push(s.format("geo.build.noNodes", { ipa: segment.ipa, n: ARTICULATORS.filter((node) => segment.tree.place[node] !== undefined).length }));
    } else if (step.kind === "class") {
      parts.push(s.format("geo.build.noClass", { ipa: segment.ipa, description: text.description }));
    } else {
      parts.push(
        s.format("geo.build.noValue", {
          definition: ctx.payload.features[step.feature].definition,
          ipa: segment.ipa,
          description: text.description,
        }),
      );
    }
    return el("div", { class: last.ok ? "geo-feedback geo-feedback--ok" : "geo-feedback geo-feedback--no" }, ...parts);
  };

  const hint = (segment: Segment, step: BuilderStep): string => {
    const description = segmentText(ctx, ctx.prefs().language, segment.id).description;
    if (step.kind === "articulators") return ctx.strings.format("geo.build.hintNodes", { ipa: segment.ipa, description });
    if (step.kind === "class") return ctx.strings.format("geo.build.hintClass", { ipa: segment.ipa, description });
    const examples = featureExamples(currentSegments(ctx), step.feature);
    const none = ctx.strings.text("geo.learn.none");
    return ctx.strings.format("geo.build.hintValue", {
      definition: ctx.payload.features[step.feature].definition,
      plus: examples.plus.join(" ") || none,
      minus: examples.minus.join(" ") || none,
    });
  };

  const question = (segment: Segment, steps: readonly BuilderStep[], step: BuilderStep): HTMLElement[] => {
    const wrong = state.last !== null && !state.last.ok ? state.last.answer : null;
    const choose = (value: string, label: string): HTMLButtonElement => {
      const button = el("button", { type: "button", class: wrong === value ? "geo-opt is-wrong" : "geo-opt" }, label);
      button.addEventListener("click", () => submit(segment, steps, value));
      return button;
    };
    let prompt: string;
    let options: HTMLElement[];
    if (step.kind === "articulators") {
      prompt = ctx.strings.text("geo.build.articulators");
      options = ARTICULATORS.map((node) => {
        const button = el(
          "button",
          { type: "button", class: "geo-opt", "aria-pressed": state.picked.includes(node) ? "true" : "false" },
          `[${featureName(ctx, node)}]`,
        );
        button.addEventListener("click", () => {
          state = togglePicked(state, node);
          render();
          card.querySelectorAll<HTMLButtonElement>(".geo-opt")[ARTICULATORS.indexOf(node)]?.focus();
        });
        return button;
      });
      const check = el("button", { type: "button", class: "btn btn--primary" }, ctx.strings.text("geo.build.check"));
      check.addEventListener("click", () => submit(segment, steps, state.picked));
      options.push(check);
    } else if (step.kind === "class") {
      prompt = ctx.strings.text("geo.build.class");
      options = step.options.map((option) => choose(option, ctx.payload.classes[option].singular));
    } else {
      const under = step.node === undefined ? "" : `${ctx.strings.format("geo.build.under", { node: featureName(ctx, step.node) })} `;
      prompt = `${under}${ctx.payload.features[step.feature].question ?? ""}`;
      options = step.options.map((value) => choose(value, shown(step, value)));
    }
    return [
      el("p", { class: "geo-muted" }, ctx.strings.format("geo.build.step", { n: state.step + 1, total: steps.length })),
      el("p", { class: "geo-question" }, prompt),
      el("div", { class: "geo-options" }, ...options),
    ];
  };

  const submit = (segment: Segment, steps: readonly BuilderStep[], answer: string | readonly Articulator[]): void => {
    state = answerBuilder(state, segment, steps, answer);
    if (state.step >= steps.length) {
      const prefs = ctx.prefs();
      const done = prefs.done[prefs.language];
      if (!done.includes(segment.id)) ctx.updatePrefs({ done: { ...prefs.done, [prefs.language]: [...done, segment.id] } });
    }
    render();
    const feedback = card.querySelector(".geo-feedback")?.textContent;
    if (feedback) ctx.announce(feedback);
    card.querySelector<HTMLElement>(".geo-opt, [data-geo-next]")?.focus();
  };

  const render = (): void => {
    const segments = currentSegments(ctx);
    const prefs = ctx.prefs();
    let segment = segments.find((candidate) => candidate.id === state.segmentId);
    if (segment === undefined) {
      segment = segments[0];
      if (segment === undefined) return;
      state = startBuilder(segment.id);
    }
    const steps = builderSteps(segment, classesOf(segments));
    const view = builderView(state, segment, steps);
    renderPicker(ctx, picker, segments, segment.id, (id) => {
      state = startBuilder(id);
      render();
    }, prefs.done[prefs.language]);

    figure.replaceChildren(
      segmentSvg(ctx, segment.tree, segment.ipa, {
        hidden: !view.finished,
        revealed: view.revealed,
        ...(view.now === undefined ? {} : { now: view.now }),
        showPlace: view.showPlace,
        showManner: view.showManner,
      }),
    );
    caption.textContent = ctx.strings.format("geo.build.caption", { ipa: segment.ipa });

    const text = segmentText(ctx, prefs.language, segment.id);
    const progress = el(
      "div",
      { class: "geo-steps", "aria-hidden": "true" },
      ...steps.map((_, index) =>
        el("span", { class: index < state.step ? "is-done" : index === state.step ? "is-current" : "" }),
      ),
    );
    const sheet = el(
      "div",
      { class: "geo-sheet" },
      el("span", { class: "geo-sheet__ipa ipa" }, `/${segment.ipa}/`),
      el("span", {}, `${text.description} · «${segment.example}»`),
    );
    const feedback = message(segment);
    const current = steps[state.step];
    if (view.finished || current === undefined) {
      const next = el("button", { type: "button", class: "btn btn--primary", "data-geo-next": true }, ctx.strings.text("geo.build.next"));
      next.addEventListener("click", () => {
        state = startBuilder(nextSegment(segments, segment.id, ctx.prefs().done[ctx.prefs().language]));
        render();
        card.querySelector<HTMLElement>(".geo-opt")?.focus();
      });
      const again = el("button", { type: "button", class: "btn btn--quiet" }, ctx.strings.text("geo.build.again"));
      again.addEventListener("click", () => {
        state = startBuilder(segment.id);
        render();
      });
      const builtCount = ctx.prefs().done[prefs.language].filter((id) => segments.some((s) => s.id === id)).length;
      card.replaceChildren(
        progress,
        sheet,
        el(
          "div",
          { class: "geo-feedback geo-feedback--ok" },
          el("strong", {}, ctx.strings.text("geo.build.done")),
          " ",
          state.errors > 0 ? ctx.strings.format("geo.build.errors", { n: state.errors }) : ctx.strings.text("geo.build.noErrors"),
        ),
        text.notes.length > 0 ? notesList(ctx, text.notes) : "",
        el("p", { class: "geo-muted" }, ctx.strings.format("geo.build.progress", { done: builtCount, total: segments.length })),
        el("div", { class: "geo-row" }, next, again),
      );
      return;
    }
    const details = el("details", { class: "geo-hint" }, el("summary", {}, ctx.strings.text("geo.build.hint")), el("p", {}, hint(segment, current)));
    card.replaceChildren(progress, sheet, ...question(segment, steps, current), feedback ?? "", details);
  };

  return { render };
};
