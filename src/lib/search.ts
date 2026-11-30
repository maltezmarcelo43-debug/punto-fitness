import type { Product } from "./types";

/**
 * Catalog search without external services: accent/punctuation folding, a fitness synonym list,
 * typo tolerance (edit distance) and relevance scoring. Runs in the browser over the loaded catalog.
 */

/** Removes accents (combining marks U+0300–U+036F after NFD decomposition). */
export function stripAccents(text: string): string {
  return Array.from(text.normalize("NFD")).filter((c) => { const code = c.charCodeAt(0); return code < 0x300 || code > 0x36f; }).join("");
}

/** Lowercase, strip accents and turn punctuation into spaces ("L-Carnitine" → "l carnitine"). */
export function fold(text: string): string {
  return stripAccents(text).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

/**
 * Groups of words customers use for the same thing. Searching any phrase finds products that
 * contain any other phrase of its group. Add new equivalences here.
 */
const SYNONYM_GROUPS: string[][] = [
  ["proteina", "proteinas", "protein", "whey", "wey", "wei", "suero", "proteina de suero"],
  ["creatina", "creatine", "monohidrato", "monohydrate", "creatina monohidratada"],
  ["pre entreno", "preentreno", "pre entrenamiento", "preentrenamiento", "pre workout", "preworkout"],
  ["aminoacidos", "aminoacido", "amino acidos", "aminos", "amino", "bcaa", "eaa"],
  ["quemador", "quemadores", "quemador de grasa", "quemagrasa", "quema grasa", "termogenico", "fat burner", "burner"],
  ["multivitaminico", "multivitaminicos", "multivitamina", "multivitaminas", "multivitamin", "vitaminas", "vitamina"],
  ["omega", "omega 3", "aceite de pescado", "fish oil"],
  ["ganador", "ganadores", "ganador de peso", "ganador de masa", "gainer", "mass gainer"],
  ["testosterona", "testosterone", "testo", "booster", "test booster"],
  ["colageno", "collagen"],
  ["glutamina", "glutamine"],
  ["cafeina", "caffeine"],
  ["carnitina", "l carnitina", "carnitine", "l carnitine"],
  ["shaker", "shakers", "mezclador", "vaso mezclador", "botella mezcladora"],
  ["barra", "barras", "barra proteica", "barras proteicas", "protein bar"],
];

const GROUPS = SYNONYM_GROUPS.map((g) => [...new Set(g.map(fold))]);
const PHRASE_GROUPS = new Map<string, number[]>();
const SINGLE_WORDS: string[] = [];
GROUPS.forEach((g, i) => {
  for (const phrase of g) {
    const list = PHRASE_GROUPS.get(phrase) ?? [];
    list.push(i);
    PHRASE_GROUPS.set(phrase, list);
    if (!phrase.includes(" ") && phrase.length >= 4) SINGLE_WORDS.push(phrase);
  }
});

/** Allowed edit distance for a word of this length (short words must match exactly). */
function typoLimit(length: number): number {
  if (length < 4) return 0;
  return length <= 6 ? 1 : 2;
}

/** Edit distance counting an adjacent swap as one edit ("creaitna" → "creatina" is 1). */
export function editDistance(a: string, b: string, max = 3): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const rows: number[][] = [];
  for (let i = 0; i <= a.length; i++) rows.push([i, ...new Array<number>(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) rows[0]![j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let value = Math.min(rows[i - 1]![j]! + 1, rows[i]![j - 1]! + 1, rows[i - 1]![j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) value = Math.min(value, rows[i - 2]![j - 2]! + 1);
      rows[i]![j] = value;
    }
  }
  return rows[a.length]![b.length]!;
}

export type SearchTerm = { text: string; alts: string[] };

function altsOf(groups: number[]): string[] {
  return [...new Set(groups.flatMap((i) => GROUPS[i]!))];
}

/** Splits the query into terms, joining known multi-word phrases and attaching synonyms / typo fixes. */
export function parseQuery(q: string): SearchTerm[] {
  const words = fold(q).split(" ").filter(Boolean);
  const terms: SearchTerm[] = [];
  let i = 0;
  while (i < words.length) {
    let consumed = 0;
    for (let n = Math.min(4, words.length - i); n >= 1; n--) {
      const phrase = words.slice(i, i + n).join(" ");
      const groups = PHRASE_GROUPS.get(phrase);
      if (groups) {
        terms.push({ text: phrase, alts: altsOf(groups) });
        consumed = n;
        break;
      }
    }
    if (consumed) { i += consumed; continue; }
    const word = words[i]!;
    const limit = typoLimit(word.length);
    const groups = new Set<number>();
    if (limit > 0) {
      for (const known of SINGLE_WORDS) {
        if (editDistance(word, known, limit) <= limit) PHRASE_GROUPS.get(known)!.forEach((g) => groups.add(g));
      }
    }
    terms.push({ text: word, alts: altsOf([...groups]) });
    i++;
  }
  return terms;
}

type Index = { name: string; brand: string; category: string; variants: string; words: string[] };
const INDEX = new WeakMap<Product, Index>();

function indexOf(p: Product): Index {
  let idx = INDEX.get(p);
  if (!idx) {
    const name = fold(p.name);
    const brand = fold(p.brand ?? "");
    const category = fold(`${p.categoryName ?? ""} ${p.subName ?? ""}`);
    const variants = fold(p.variants.map((v) => v.label).join(" "));
    idx = { name, brand, category, variants, words: [...new Set(`${name} ${brand} ${category} ${variants}`.split(" ").filter((w) => w.length >= 4))] };
    INDEX.set(p, idx);
  }
  return idx;
}

const FIELD_WEIGHTS: [keyof Omit<Index, "words">, number][] = [["name", 10], ["brand", 6], ["category", 4], ["variants", 2]];

function termScore(idx: Index, term: SearchTerm): number {
  let best = 0;
  for (const [field, weight] of FIELD_WEIGHTS) {
    const value = idx[field];
    if (!value) continue;
    if (value.includes(term.text)) best = Math.max(best, weight + (` ${value}`.includes(` ${term.text}`) ? 2 : 0));
    for (const alt of term.alts) if (` ${value}`.includes(` ${alt}`)) best = Math.max(best, weight * 0.8);
  }
  if (best === 0) {
    const limit = typoLimit(term.text.length);
    if (limit > 0 && idx.words.some((w) => editDistance(term.text, w, limit) <= limit)) best = 3;
  }
  return best;
}

/** 0 when the product does not match every term; higher means more relevant. */
export function searchScore(p: Product, terms: SearchTerm[]): number {
  if (terms.length === 0) return 1;
  const idx = indexOf(p);
  let total = 0;
  for (const term of terms) {
    const score = termScore(idx, term);
    if (score === 0) return 0;
    total += score;
  }
  return total;
}

/** Best matches first, for the quick suggestions under the search box. */
export function suggestProducts(products: Product[], q: string, limit = 5): Product[] {
  const terms = parseQuery(q);
  if (terms.length === 0) return [];
  return products
    .map((p) => ({ p, s: searchScore(p, terms) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || Number(b.p.featured) - Number(a.p.featured) || a.p.sortOrder - b.p.sortOrder)
    .slice(0, limit)
    .map((x) => x.p);
}
