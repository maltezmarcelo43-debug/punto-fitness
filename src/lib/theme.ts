export type Theme = "dark" | "light";
export const THEME_STORAGE_KEY = "pf_theme";

/** Stored choice wins; otherwise the system preference; dark is the brand default. */
export function resolveTheme(stored: string | null, prefersLight: boolean): Theme {
  if (stored === "dark" || stored === "light") return stored;
  return prefersLight ? "light" : "dark";
}

/** Runs before first paint (inline in <head>) so SSR HTML never flashes the wrong theme. */
export const THEME_BOOT_SCRIPT = `(function(){try{var s=localStorage.getItem("${THEME_STORAGE_KEY}");var t=s==="light"||s==="dark"?s:(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme="dark";}})();`;

export type ThemePreference = Theme | "system";

/** Reads the stored choice; anything else (missing, garbage) means "follow the device". */
export function readPreference(stored: string | null): ThemePreference {
  return stored === "dark" || stored === "light" ? stored : "system";
}
