import type { CosmicObject } from "@/data/catalog";
import type { ScaleDef } from "@/data/scales";
import { translate, type Lang } from "./index";

export const localizeObject = (obj: CosmicObject, _lang?: Lang): CosmicObject => obj;

export const localizeScale = (def: ScaleDef, _lang?: Lang): ScaleDef => def;

/** Display name for a scene label. */
export function labelName(lang: Lang, name: string, _id?: string) {
  return translate(lang, `label.${name}`, name);
}

export const labelSub = (_lang: Lang, sub?: string) => sub;
