export type Theme = "dark" | "light";
export const THEME_STORAGE_KEY = "pf_theme";

/** Stored choice wins; otherwise the system preference; dark is the brand default. */
export function resolveTheme(stored: string | null, prefersLight: boolean): Theme {
  if (stored === "dark" || stored === "light") return stored;
  return prefersLight ? "light" : "dark";
}

/** The store is light-only: runs before first paint (inline in <head>), forces light and clears any old dark choice. */
export const THEME_BOOT_SCRIPT = `(function(){document.documentElement.dataset.theme="light";try{localStorage.removeItem("${THEME_STORAGE_KEY}");}catch(e){}})();`;

export type ThemePreference = Theme | "system";

/** Reads the stored choice; anything else (missing, garbage) means "follow the device". */
export function readPreference(stored: string | null): ThemePreference {
  return stored === "dark" || stored === "light" ? stored : "system";
}
