import { inFrame } from "@/lib/embed";
import { arSky, arSupported, startArSky, stopArSky } from "@/lib/arSky";
import { useState } from "react";
import { LocateFixed, MapPin, Smartphone } from "lucide-react";
import { PLACES } from "@/lib/sky";
import { useCosmos } from "@/store/cosmos";
import { useLang } from "@/i18n";

/** City selector for "My Sky". */
export function ObserverPicker() {
  const scale = useCosmos((s) => s.scale);
  const observer = useCosmos((s) => s.observer);
  const tour = useCosmos((s) => s.tour.active);
  const setObserver = useCosmos((s) => s.setObserver);
  const { t } = useLang();
  const [status, setStatus] = useState<"idle" | "locating" | "failed">("idle");
  const [ar, setAr] = useState<"off" | "on" | "denied" | "framed">(arSky.active ? "on" : "off");

  if (scale !== "sky" || tour) return null;

  const locate = () => {
    if (!navigator.geolocation) return setStatus("failed");
    setStatus("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setObserver({
          id: "me",
          name: t("sky.myPlace"),
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
        });
        setStatus("idle");
      },
      () => setStatus("failed"),
      { timeout: 8000 },
    );
  };

  const options = observer.id === "me" ? [observer, ...PLACES] : PLACES;

  return (
    <div className="glass animate-fade-up pointer-events-auto flex flex-wrap items-center gap-2 rounded-2xl px-3 py-2 text-[13px]">
      <MapPin size={14} className="text-flare" aria-hidden />
      <label htmlFor="observer-city" className="text-dim">
        {t("sky.viewingFrom")}
      </label>
      <select
        id="observer-city"
        value={observer.id}
        onChange={(e) => {
          const p = options.find((x) => x.id === e.target.value);
          if (p) setObserver(p);
        }}
        className="rounded-lg border border-white/10 bg-deep px-2 py-1 font-display text-star focus-visible:outline-2 focus-visible:outline-accent"
      >
        {options.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={locate}
        className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-dim transition hover:bg-white/8 hover:text-star"
      >
        <LocateFixed size={13} /> {status === "locating" ? t("sky.locating") : t("sky.myLocation")}
      </button>
      {arSupported() && (
        <button
          type="button"
          aria-pressed={ar === "on"}
          onClick={async () => {
            if (inFrame() && ar !== "on") return setAr("framed");
            if (ar === "on") {
              stopArSky();
              setAr("off");
            } else setAr((await startArSky()) ? "on" : "denied");
          }}
          className={`inline-flex items-center gap-1 rounded-full px-2 py-1 transition ${ar === "on" ? "bg-flare/15 text-flare" : "text-dim hover:bg-white/8 hover:text-star"}`}
        >
          <Smartphone size={13} /> {t(ar === "on" ? "sky.arOn" : "sky.ar")}
        </button>
      )}
      {status === "failed" && <span className="w-full text-[11px] text-flare">{t(inFrame() ? "sky.locateFramed" : "sky.locateFailed")}</span>}
      {ar === "denied" && <span className="w-full text-[11px] text-flare">{t("sky.arDenied")}</span>}
      {ar === "framed" && <span className="w-full text-[11px] text-flare">{t("sky.arFramed")}</span>}
      {ar === "on" && <span className="w-full text-[11px] text-dim">{t("sky.arHint")}</span>}
    </div>
  );
}
