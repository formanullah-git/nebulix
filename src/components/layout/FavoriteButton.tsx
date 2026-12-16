import { Star } from "lucide-react";
import { useLang } from "@/i18n";
import { useLibrary } from "@/store/library";

/** Star toggle that keeps an object in the favourites list. */
export function FavoriteButton({ id }: { id: string }) {
  const { t } = useLang();
  const on = useLibrary((s) => s.favorites.includes(id));
  const toggle = useLibrary((s) => s.toggleFavorite);
  return (
    <button
      type="button"
      onClick={() => toggle(id)}
      aria-pressed={on}
      aria-label={t(on ? "lib.remove" : "lib.add")}
      title={t(on ? "lib.remove" : "lib.add")}
      className={`grid h-10 w-10 place-items-center rounded-full transition hover:bg-white/8 ${on ? "text-flare" : "text-dim hover:text-star"}`}
    >
      <Star size={17} className={on ? "fill-flare" : ""} />
    </button>
  );
}
