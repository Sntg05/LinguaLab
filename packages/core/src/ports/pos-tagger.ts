import type { Result } from "../result";

export type PosTaggerError =
  | { readonly code: "unsupported-language"; readonly languageCode: string }
  | { readonly code: "model-unavailable"; readonly detail: string };

export interface PosTagOptions {
  /**
   * La oración tiene que tener un verbo: si el etiquetado no da ninguno, se
   * elige la lectura con verbo que el modelo puntúa mejor (`tagRequiringVerb`).
   * Lo pide el árbol de la portada; la estación etiqueta sin esta condición.
   */
  readonly requireVerb?: boolean;
}

/**
 * Puerto hacia un etiquetador de categorías gramaticales (UPOS). Recibe las
 * palabras ya separadas y devuelve una etiqueta por palabra, en orden. Que el
 * modelo no se pueda descargar es una respuesta tipada, no una excepción.
 */
export interface PosTaggerPort {
  listLanguages(): readonly string[];
  tag(
    tokens: readonly string[],
    languageCode: string,
    options?: PosTagOptions,
  ): Promise<Result<readonly string[], PosTaggerError>>;
}
