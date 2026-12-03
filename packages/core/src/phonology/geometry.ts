/**
 * Geometría de rasgos: el modelo de árbol y las operaciones que enseña la página
 * `/rasgos`.
 *
 * MÉTODO
 *
 * La geometría de rasgos (Clements 1985; revisión de McCarthy 1988) agrupa los
 * rasgos distintivos de un segmento en nodos: los que se comportan juntos en los
 * procesos fonológicos cuelgan del mismo nodo. El modelo es el de los cursos de
 * fonología del español: una raíz con [consonántico] y [sonante]; una zona
 * laríngea con [sonoro]; una zona articulatoria con solo los articuladores que
 * intervienen ([labial], [coronal], [dorsal]) y sus dependientes; y los rasgos de
 * modo, que cuelgan de la raíz.
 *
 * Dos añadidos para el inglés, que el español no necesita: [glotis extendida] en
 * la zona laríngea (la /h/) y [tenso] bajo [dorsal] (los pares /i ɪ/, /u ʊ/).
 *
 * LO QUE NO HACE
 *
 * No decide entre análisis: los valores discutibles están en los inventarios con
 * la marca `review`, y la página dice por qué se eligió cada uno.
 */

export type Binary = "+" | "-";
export type ContinuantValue = Binary | "contour";

export const ARTICULATORS = ["labial", "coronal", "dorsal"] as const;
export type Articulator = (typeof ARTICULATORS)[number];

/** Los dependientes de cada articulador, en el orden en que se dibujan. */
export const DEPENDENTS = {
  labial: ["round"],
  coronal: ["anterior", "distributed"],
  dorsal: ["high", "low", "back", "tense"],
} as const satisfies Record<Articulator, readonly string[]>;

export type Dependent = (typeof DEPENDENTS)[Articulator][number];

export const MANNER_FEATURES = ["continuant", "strident", "lateral", "nasal"] as const;
export type MannerFeature = (typeof MANNER_FEATURES)[number];

export type FeatureName =
  | "consonantal"
  | "sonorant"
  | "voice"
  | "spreadGlottis"
  | Dependent
  | MannerFeature;

export interface PlaceNodes {
  readonly labial?: { readonly round?: Binary };
  readonly coronal?: { readonly anterior?: Binary; readonly distributed?: Binary };
  readonly dorsal?: {
    readonly high?: Binary;
    readonly low?: Binary;
    readonly back?: Binary;
    readonly tense?: Binary;
  };
}

export interface FeatureTree {
  readonly consonantal: Binary;
  readonly sonorant: Binary;
  readonly voice: Binary;
  readonly spreadGlottis?: Binary;
  readonly place: PlaceNodes;
  readonly continuant?: ContinuantValue;
  readonly strident?: Binary;
  readonly lateral?: Binary;
  readonly nasal?: Binary;
}

export type SlotZone = "root" | "laryngeal" | "place" | "manner";

/**
 * Un punto del árbol: un rasgo con su valor, o un nodo articulador (`node`).
 * La clave (`labial.round`, `manner.continuant`…) es estable: la usan las
 * diferencias, el constructor, las marcas «revisar» y la página.
 */
export interface FeatureSlot {
  readonly key: string;
  readonly zone: SlotZone;
  readonly feature: FeatureName | Articulator;
  readonly node?: Articulator;
  readonly value: ContinuantValue | "node";
}

/** Los articuladores presentes, en el orden canónico. */
export const articulatorsOf = (tree: FeatureTree): Articulator[] =>
  ARTICULATORS.filter((articulator) => tree.place[articulator] !== undefined);

const dependentValue = (
  tree: FeatureTree,
  node: Articulator,
  feature: Dependent,
): Binary | undefined =>
  (tree.place[node] as Readonly<Record<string, Binary | undefined>> | undefined)?.[feature];

/** El árbol como lista de puntos, de arriba abajo y de izquierda a derecha. */
export const flattenTree = (tree: FeatureTree): FeatureSlot[] => {
  const slots: FeatureSlot[] = [
    { key: "root.consonantal", zone: "root", feature: "consonantal", value: tree.consonantal },
    { key: "root.sonorant", zone: "root", feature: "sonorant", value: tree.sonorant },
    { key: "laryngeal.voice", zone: "laryngeal", feature: "voice", value: tree.voice },
  ];
  if (tree.spreadGlottis !== undefined) {
    slots.push({
      key: "laryngeal.spreadGlottis",
      zone: "laryngeal",
      feature: "spreadGlottis",
      value: tree.spreadGlottis,
    });
  }
  for (const node of articulatorsOf(tree)) {
    slots.push({ key: `place.${node}`, zone: "place", feature: node, value: "node" });
    for (const feature of DEPENDENTS[node] as readonly Dependent[]) {
      const value = dependentValue(tree, node, feature);
      if (value !== undefined)
        slots.push({ key: `${node}.${feature}`, zone: "place", feature, node, value });
    }
  }
  for (const feature of MANNER_FEATURES) {
    const value = tree[feature];
    if (value !== undefined)
      slots.push({ key: `manner.${feature}`, zone: "manner", feature, value });
  }
  return slots;
};

/** Las claves que cambian de un árbol a otro: valor distinto, o presente en uno solo. */
export const treeDifferences = (a: FeatureTree, b: FeatureTree): string[] => {
  const left = new Map(flattenTree(a).map((slot) => [slot.key, slot.value]));
  const right = new Map(flattenTree(b).map((slot) => [slot.key, slot.value]));
  const keys = [...new Set([...left.keys(), ...right.keys()])];
  return keys.filter((key) => left.get(key) !== right.get(key));
};

export const sameTree = (a: FeatureTree, b: FeatureTree): boolean =>
  treeDifferences(a, b).length === 0;

export type TreeProblemCode =
  | "consonant-without-place"
  | "vocoid-without-dorsal"
  | "high-and-low"
  | "contour-on-sonorant"
  | "strident-on-sonorant"
  | "nasal-obstruent"
  | "lateral-without-coronal"
  | "voiceless-sonorant";

export interface TreeProblem {
  readonly code: TreeProblemCode;
}

/**
 * Lo que un árbol de estas dos lenguas no puede tener. No es la teoría entera:
 * son las restricciones que un estudiante rompe al dibujar a mano, y las que
 * mantienen honestos a los inventarios (cada fonema las cumple, por prueba).
 */
/** Cada restricción, con el predicado que la rompe. */
const TREE_RULES: readonly (readonly [TreeProblemCode, (tree: FeatureTree) => boolean])[] = [
  [
    "consonant-without-place",
    (tree) => tree.consonantal === "+" && articulatorsOf(tree).length === 0,
  ],
  [
    "vocoid-without-dorsal",
    (tree) => tree.consonantal === "-" && tree.sonorant === "+" && tree.place.dorsal === undefined,
  ],
  ["high-and-low", (tree) => tree.place.dorsal?.high === "+" && tree.place.dorsal.low === "+"],
  ["contour-on-sonorant", (tree) => tree.continuant === "contour" && tree.sonorant === "+"],
  ["strident-on-sonorant", (tree) => tree.strident !== undefined && tree.sonorant === "+"],
  ["nasal-obstruent", (tree) => tree.nasal === "+" && tree.sonorant === "-"],
  ["lateral-without-coronal", (tree) => tree.lateral === "+" && tree.place.coronal === undefined],
  ["voiceless-sonorant", (tree) => tree.sonorant === "+" && tree.voice === "-"],
];

export const checkTree = (tree: FeatureTree): TreeProblem[] =>
  TREE_RULES.filter(([, broken]) => broken(tree)).map(([code]) => ({ code }));
