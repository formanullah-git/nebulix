import { CATALOG_BY_ID } from "@/data/catalog";
import { dateToJD, jdToDate } from "./astro";
import { clock } from "./clock";

/**
 * Shareable links: ?focus=<object id>&t=<ISO time>.
 * The query string sits before the router's #hash, so it works on any host.
 */
export function buildShareUrl(id: string) {
  const url = new URL(window.location.href);
  url.search = "";
  url.searchParams.set("focus", id);
  url.searchParams.set("t", jdToDate(clock.jd).toISOString().slice(0, 16) + "Z");
  return url.toString();
}

export function readDeepLink() {
  try {
    const p = new URLSearchParams(window.location.search);
    const focus = p.get("focus");
    const t = p.get("t");
    const date = t ? new Date(t) : null;
    return {
      focus: focus && CATALOG_BY_ID[focus] ? focus : null,
      jd: date && !Number.isNaN(date.getTime()) ? dateToJD(date) : null,
    };
  } catch {
    return { focus: null, jd: null };
  }
}
