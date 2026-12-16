import { useEffect, useId, useState } from "react";
import { Pause, Play, Ruler, RotateCcw, Rewind } from "lucide-react";
import { clock, resetClockToNow } from "@/lib/clock";
import { jdToDate } from "@/lib/astro";
import { SPEEDS, useCosmos } from "@/store/cosmos";
import { locale, useLang } from "@/i18n";
import { IconButton } from "./IconButton";

function useSimDate() {
  const [date, setDate] = useState(() => jdToDate(clock.jd));
  useEffect(() => {
    const id = window.setInterval(() => setDate(jdToDate(clock.jd)), 100);
    return () => window.clearInterval(id);
  }, []);
  return date;
}

export function TimeControls() {
  const scale = useCosmos((s) => s.scale);
  const paused = useCosmos((s) => s.paused);
  const reverse = useCosmos((s) => s.reverse);
  const speedIndex = useCosmos((s) => s.speedIndex);
  const observer = useCosmos((s) => s.observer);
  const tour = useCosmos((s) => s.tour.active || s.storyActive);
  const trueScale = useCosmos((s) => s.trueScale);
  const setTrueScale = useCosmos((s) => s.setTrueScale);
  const toggle = useCosmos((s) => s.toggle);
  const setSpeed = useCosmos((s) => s.setSpeed);
  const { lang, t } = useLang();
  const date = useSimDate();
  const speedId = useId();
  const valid = !Number.isNaN(date.getTime());

  if ((scale !== "solar" && scale !== "sky" && scale !== "journey") || tour) return null;

  // In "My Sky" show the observer's local time; elsewhere UTC.
  const tz = scale === "sky" ? observer.tz : "UTC";
  const fmtDate = new Intl.DateTimeFormat(locale(lang), { day: "2-digit", month: "short", year: "numeric", timeZone: tz });
  const fmtTime = new Intl.DateTimeFormat(locale(lang), { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: tz });
  const zone = scale === "sky" ? observer.name : "UTC";

  return (
    <div className="glass animate-fade-up flex max-w-full items-center gap-0.5 rounded-full py-1 pl-1 pr-2 sm:gap-1 sm:pr-4">
      <IconButton label={reverse ? t("time.forward") : t("time.backward")} active={reverse} onClick={() => toggle("reverse")} shortcut="R">
        <Rewind size={15} />
      </IconButton>
      <IconButton label={paused ? t("time.play") : t("time.pause")} onClick={() => toggle("paused")} shortcut="Space">
        {paused ? <Play size={16} /> : <Pause size={16} />}
      </IconButton>
      <label className="ml-0.5 flex items-center gap-2 sm:ml-1 sm:gap-3">
        <span className="sr-only">{t("time.speed")}</span>
        <input
          id={speedId}
          type="range"
          className="nb-range w-[62px] sm:w-32"
          min={0}
          max={SPEEDS.length - 1}
          step={1}
          value={speedIndex}
          onChange={(e) => setSpeed(Number(e.target.value))}
          aria-valuetext={t(`speed.${speedIndex}`)}
        />
        <span className="w-[66px] whitespace-nowrap font-mono text-[10px] text-soft sm:w-[78px] sm:text-[11px]">
          {reverse ? "−" : ""}
          {t(`speed.${speedIndex}`)}
        </span>
      </label>
      <span className="mx-2 hidden h-5 w-px bg-white/10 sm:block" aria-hidden />
      <span className="hidden font-mono text-[11px] tabular-nums text-star sm:block">
        {valid ? fmtDate.format(date) : "—"}
        <span className="ml-2 text-dim">{valid ? `${fmtTime.format(date)} ${zone}` : ""}</span>
      </span>
      <button
        type="button"
        onClick={resetClockToNow}
        className="ml-0.5 inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-1.5 text-[11px] text-dim transition hover:bg-white/8 hover:text-star sm:ml-2 sm:px-2"
        title={t("time.nowTitle")}
      >
        <RotateCcw size={12} /> {t("time.now")}
      </button>
      {scale === "solar" && (
        <button
          type="button"
          onClick={() => setTrueScale(!trueScale)}
          aria-pressed={trueScale}
          title={`${t("mode.trueScaleHint")} (S)`}
          aria-label={t("mode.trueScale")}
          className={`ml-0.5 inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-1.5 text-[11px] transition sm:ml-1 sm:px-2.5 ${
            trueScale ? "bg-flare/20 text-flare" : "text-dim hover:bg-white/8 hover:text-star"
          }`}
        >
          <Ruler size={12} /> <span className="max-[379px]:hidden">{t("mode.trueScale")}</span>
        </button>
      )}
    </div>
  );
}
