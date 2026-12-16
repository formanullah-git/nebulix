import type { ReactNode } from "react";

interface Props {
  label: string;
  onClick: () => void;
  active?: boolean;
  children: ReactNode;
  shortcut?: string;
  className?: string;
}

export function IconButton({ label, onClick, active, children, shortcut, className = "" }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      title={shortcut ? `${label} (${shortcut})` : label}
      className={`group relative grid h-9 w-9 shrink-0 place-items-center rounded-full text-soft transition hover:bg-white/8 hover:text-star focus-visible:outline-2 focus-visible:outline-accent ${
        active ? "bg-white/10 text-star" : ""
      } ${className}`}
    >
      {children}
    </button>
  );
}
