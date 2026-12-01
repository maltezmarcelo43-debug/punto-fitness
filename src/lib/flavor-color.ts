import { stripAccents } from "./search";

/** Rediseño visual v3: color dot for a flavor named in a variant label ("5 lb · Helado de vainilla"). Null when no flavor is recognized. */
const FLAVORS: [string, string][] = [
  ["mantequilla de mani", "#b45309"],
  ["frutos rojos", "#be123c"],
  ["blue razz", "#2563eb"],
  ["sin sabor", "#e5e7eb"],
  ["vainilla", "#f3e3b5"],
  ["chocolate", "#6b3e26"],
  ["fresa", "#ec4899"],
  ["cookies", "#8b5e3c"],
  ["galleta", "#8b5e3c"],
  ["caramelo", "#c47f2c"],
  ["banano", "#facc15"],
  ["platano", "#facc15"],
  ["mango", "#f59e0b"],
  ["limon", "#84cc16"],
  ["lima", "#84cc16"],
  ["uva", "#7c3aed"],
  ["cereza", "#dc2626"],
  ["sandia", "#f43f5e"],
  ["naranja", "#f97316"],
  ["mora", "#6d28d9"],
  ["coco", "#f5f5f4"],
  ["moka", "#6f4e37"],
  ["cafe", "#78350f"],
  ["mani", "#b45309"],
  ["pina", "#fde047"],
  ["manzana", "#65a30d"],
  ["tropical", "#14b8a6"],
  ["natural", "#e5e7eb"],
];

export function flavorColor(label: string): string | null {
  const text = ` ${stripAccents(label).toLowerCase().replace(/[^a-z0-9]+/g, " ")} `;
  for (const [name, color] of FLAVORS) {
    if (text.includes(` ${name} `)) return color;
  }
  return null;
}
