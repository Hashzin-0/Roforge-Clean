export type SiteTheme = "dark" | "light";

export const THEME_STORAGE_KEY = "roforge-site-theme-v1";
export const THEME_EVENT = "roforge/site-theme";
export const THEME_COLOR: Record<SiteTheme, string> = { dark: "#101910", light: "#f6efe6" };

export function readStoredTheme(value: string | null | undefined): SiteTheme {
  return value === "light" ? "light" : "dark";
}

// Fixed source; no stored value is interpolated into the script or used as markup.
export const THEME_BOOTSTRAP = `(()=>{try{const t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)})==="light"?"light":"dark";document.documentElement.dataset.theme=t;}catch{}})();`;
