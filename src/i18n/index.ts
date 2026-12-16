import { UI } from "./ui";

/** The site is English only. */
export type Lang = "en";

try {
  // Forget a language choice saved by an earlier version of the site.
  localStorage.removeItem("nebulix.lang");
} catch {
  /* storage unavailable */
}

export function translate(_lang: Lang, key: string, fallback?: string, vars?: Record<string, string | number>) {
  let s = UI[key]?.en ?? fallback ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}

const t = (key: string, fallback?: string, vars?: Record<string, string | number>) => translate("en", key, fallback, vars);
const num = (s: string | number) => String(s);

export function useLang() {
  return { lang: "en" as Lang, t, num };
}

export const locale = (_lang?: Lang) => "en-GB";
