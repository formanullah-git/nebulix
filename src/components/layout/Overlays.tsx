import { useIsPhone } from "@/hooks/useIsPhone";
import { SCALES, SCALE_BY_ID } from "@/data/scales";
import { useCosmos } from "@/store/cosmos";
import { useLang } from "@/i18n";
import { localizeScale } from "@/i18n/content";

/** Darkens and streaks the screen while travelling between scales. */
export function TransitionVeil() {
  const phase = useCosmos((s) => s.phase);
  const pending = useCosmos((s) => s.pendingScale);
  const scale = useCosmos((s) => s.scale);
  const prev = useCosmos((s) => s.previousScale);
  const { lang, t, num } = useLang();
  const target = pending ?? scale;
  const from = phase === "out" ? scale : prev;
  const outward = from ? SCALE_BY_ID[target].index > SCALE_BY_ID[from].index : true;
  const visible = phase === "out";
  const exp = from ? Math.round(Math.abs(Math.log10(SCALE_BY_ID[target].sizeLy / SCALE_BY_ID[from].sizeLy))) : 0;

  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-0 z-40 grid place-items-center transition-opacity ${visible ? "opacity-100 duration-500" : "opacity-0 duration-[900ms]"}`}
      style={{
        background: outward
          ? "radial-gradient(circle at 50% 50%, rgba(2,3,10,.35) 0%, rgba(2,3,10,.96) 60%)"
          : "radial-gradient(circle at 50% 50%, rgba(255,214,160,.18) 0%, rgba(2,3,10,.96) 55%)",
      }}
    >
      {phase !== "idle" && (
        <div className="text-center">
          <p className="font-mono text-[11px] tracking-[0.3em] text-flare">
            {outward ? t("veil.out") : t("veil.in")} · ×10<sup>{num(outward ? exp : -exp)}</sup>
          </p>
          <p className="mt-2 font-display text-2xl text-star">{localizeScale(SCALE_BY_ID[target], lang).name}</p>
        </div>
      )}
    </div>
  );
}

/** Feedback for "keep scrolling to travel to the next scale". */
export function EdgeHint() {
  const edge = useCosmos((s) => s.edgePush);
  const scale = useCosmos((s) => s.scale);
  const { lang, t } = useLang();
  if (!edge) return null;
  const next = SCALES[SCALE_BY_ID[scale].index + edge.dir];
  if (!next) return null;
  return (
    <div className="pointer-events-none absolute left-1/2 top-24 z-30 -translate-x-1/2 md:top-6">
      <div className="glass rounded-full px-4 py-2 text-center">
        <p className="font-mono text-[10px] tracking-[0.2em] text-dim">{edge.dir > 0 ? t("edge.out") : t("edge.in")}</p>
        <p className="font-display text-sm text-star">{localizeScale(next, lang).name}</p>
        <div className="mt-1.5 h-0.5 w-40 overflow-hidden rounded bg-white/10">
          <div className="h-full bg-flare transition-[width] duration-150" style={{ width: `${edge.progress * 100}%` }} />
        </div>
      </div>
    </div>
  );
}

const SHORTCUTS: [string, string][] = [
  ["1 – 7", "key.scales"],
  ["− / =", "key.step"],
  ["[ / ]", "key.cycle"],
  ["/  ·  Ctrl K", "key.search"],
  ["T", "key.tour"],
  ["Esc", "key.esc"],
  ["H", "key.home"],
  ["Space", "key.space"],
  ["← / →", "key.speed"],
  ["R", "key.reverse"],
  ["N", "key.now"],
  ["L / O / C", "key.toggles"],
  ["P", "key.photo"],
  ["S", "key.trueScale"],
  ["M", "key.sound"],
  ["F", "key.full"],
];

const D3_CELESTIAL_LICENSE = `Copyright (c) 2015, Olaf Frohn
All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.`;

const CREDIT_LINES = [
  "Stars: XHIP extended Hipparcos compilation (Anderson & Francis 2012), constellation lines and names via d3-celestial (BSD-3-Clause).",
  "Earth imagery: NASA Blue Marble and Earth at Night (public domain).",
  "Moon map: NASA's Scientific Visualization Studio, CGI Moon Kit, from Lunar Reconnaissance Orbiter (LRO) data (public domain).",
  "Mercury, Venus (cloud tops), Mars, Jupiter, Saturn and its rings, Uranus and Neptune maps: Solar System Scope (solarsystemscope.com), based on NASA mission imagery, licensed CC BY 4.0. Resized for the web. The Neptune map shows the planet as Voyager 2 saw it in 1989.",
  "Sun, Moon and planet positions in My Sky, sidereal time and eclipses: astronomy-engine (MIT).",
  "Planet orbits: JPL approximate Keplerian elements (E. M. Standish).",
  "Rendering: three.js, React Three Fiber, drei, postprocessing (MIT / Zlib). Simplex noise by Ashima Arts and Stefan Gustavson (MIT).",
  "Fonts: Inter and JetBrains Mono (SIL Open Font License).",
];

export function CreditsOverlay({ onClose }: { onClose: () => void }) {
  const { t } = useLang();
  return (
    <div className="absolute inset-0 z-50 grid place-items-center bg-void/50 p-4 backdrop-blur-sm" onClick={onClose} role="dialog" aria-modal="true" aria-label={t("credits.title")}>
      <div className="glass animate-fade-up flex max-h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 pt-5">
          <p className="font-mono text-[10px] tracking-[0.22em] text-dim">NEBULIX</p>
          <h2 className="mt-1 font-display text-xl text-star">{t("credits.title")}</h2>
        </div>
        <div className="no-scrollbar mt-3 overflow-y-auto px-5 pb-4 text-[13px] leading-relaxed text-soft">
          <ul className="flex list-disc flex-col gap-2 pl-4">
            {CREDIT_LINES.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
          <p className="mt-4 font-mono text-[10px] tracking-[0.18em] text-dim">D3-CELESTIAL LICENSE</p>
          <pre className="mt-2 whitespace-pre-wrap rounded-lg bg-white/[0.04] p-3 font-mono text-[10.5px] leading-relaxed text-dim">{D3_CELESTIAL_LICENSE}</pre>
        </div>
        <div className="border-t border-white/8 p-3">
          <button type="button" onClick={onClose} className="w-full rounded-full bg-white/10 py-2 text-sm text-star transition hover:bg-white/15">
            {t("help.close")}
          </button>
        </div>
      </div>
    </div>
  );
}

export function HelpOverlay({ onClose, onCredits }: { onClose: () => void; onCredits?: () => void }) {
  const { t } = useLang();
  const touch = useIsPhone() || (typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches);
  if (touch) {
    return (
      <div className="absolute inset-0 z-50 grid place-items-center bg-void/50 p-4 backdrop-blur-sm" onClick={onClose} role="dialog" aria-modal="true" aria-label={t("help.touchTitle")}>
        <div className="glass animate-fade-up w-full max-w-sm rounded-2xl p-5" onClick={(e) => e.stopPropagation()}>
          <p className="font-mono text-[10px] tracking-[0.22em] text-dim">{t("help.eyebrow")}</p>
          <h2 className="mt-1 font-display text-xl text-star">{t("help.touchTitle")}</h2>
          <p className="mt-3 text-sm leading-relaxed text-soft">{t("help.touch")}</p>
          {onCredits && (
            <button type="button" onClick={onCredits} className="mt-4 text-xs text-accent underline-offset-4 hover:underline">
              {t("credits.title")}
            </button>
          )}
          <button type="button" onClick={onClose} className="mt-5 w-full rounded-full bg-white/10 py-2.5 text-sm text-star transition hover:bg-white/15">
            {t("help.close")}
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="absolute inset-0 z-50 grid place-items-center bg-void/50 p-4 backdrop-blur-sm" onClick={onClose} role="dialog" aria-modal="true" aria-label={t("help.title")}>
      <div className="glass animate-fade-up w-full max-w-sm rounded-2xl p-5" onClick={(e) => e.stopPropagation()}>
        <p className="font-mono text-[10px] tracking-[0.22em] text-dim">{t("help.eyebrow")}</p>
        <h2 className="mt-1 font-display text-xl text-star">{t("help.title")}</h2>
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          {SHORTCUTS.map(([k, v]) => (
            <div key={k} className="contents">
              <dt>
                <kbd className="rounded-md border border-white/12 bg-white/5 px-1.5 py-0.5 font-mono text-[11px] text-star">{k}</kbd>
              </dt>
              <dd className="text-soft">{t(v)}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-xs leading-relaxed text-dim">{t("help.mouse")}</p>
        {onCredits && (
          <button type="button" onClick={onCredits} className="mt-3 text-xs text-accent underline-offset-4 hover:underline">
            {t("credits.title")}
          </button>
        )}
        <button type="button" onClick={onClose} className="mt-5 w-full rounded-full bg-white/10 py-2 text-sm text-star transition hover:bg-white/15">
          {t("help.close")}
        </button>
      </div>
    </div>
  );
}
