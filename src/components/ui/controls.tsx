import { useId, type ReactNode } from "react";

/** Labelled slider. The value readout is for sighted users; the input carries the real value for screen readers. */
export function Slider({
  label,
  value,
  min,
  max,
  step = 0.05,
  onChange,
  format,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}) {
  const id = useId();
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="py-1.5">
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="text-[13.5px] text-soft">
          {label}
        </label>
        <span className="font-mono text-[12px] tabular-nums text-dim" aria-hidden>
          {format ? format(value) : `${Math.round(pct)}%`}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="nb-range mt-1 h-8 w-full"
        style={{ "--p": `${pct}%` } as React.CSSProperties}
      />
    </div>
  );
}

/** Segmented control (radio group). */
export function Seg<T extends string>({
  label,
  value,
  options,
  onChange,
  hint,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  hint?: string;
}) {
  const id = useId();
  return (
    <div className="py-1.5">
      <p id={id} className="text-[13.5px] text-soft">
        {label}
      </p>
      <div role="radiogroup" aria-labelledby={id} className="mt-1.5 flex rounded-xl bg-white/[0.06] p-0.5">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            onClick={() => onChange(o.value)}
            className={`min-h-9 flex-1 rounded-[10px] px-1.5 text-[12.5px] font-medium transition ${
              value === o.value ? "bg-white/[0.16] text-star shadow-[0_1px_0_rgb(255_255_255/0.12)_inset]" : "text-dim hover:text-star"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
      {hint && <p className="mt-1 text-[11.5px] leading-snug text-faint">{hint}</p>}
    </div>
  );
}

/** On/off switch row. */
export function Switch({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-11 w-full items-center justify-between gap-3 py-1.5 text-left"
    >
      <span className="min-w-0">
        <span className="block text-[13.5px] text-soft">{label}</span>
        {hint && <span className="block text-[11.5px] leading-snug text-faint">{hint}</span>}
      </span>
      <span className={`relative h-[26px] w-[44px] shrink-0 rounded-full transition-colors ${checked ? "bg-flare" : "bg-white/15"}`} aria-hidden>
        <span className={`absolute top-[3px] h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? "left-[21px]" : "left-[3px]"}`} />
      </span>
    </button>
  );
}

export function Row({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-2 py-1.5">{children}</div>;
}

export function ActionButton({ label, icon, onClick, disabled }: { label: string; icon?: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-white/[0.07] px-3 text-[13px] font-medium text-soft transition hover:bg-white/[0.13] hover:text-star disabled:opacity-40"
    >
      {icon}
      {label}
    </button>
  );
}
