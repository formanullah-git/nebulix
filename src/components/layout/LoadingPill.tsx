import { useEffect, useState } from "react";
import { useLang } from "@/i18n";
import { useUi } from "@/store/ui";

/** A small status pill while a layer downloads (shown only if it takes more than a moment). */
export function LoadingPill() {
  const loading = useUi((s) => s.loading);
  const { t } = useLang();
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!loading) return setShow(false);
    const id = window.setTimeout(() => setShow(true), 250);
    return () => window.clearTimeout(id);
  }, [loading]);
  if (!show) return null;
  return (
    <div role="status" aria-live="polite" className="glass animate-fade-in pointer-events-none absolute left-1/2 top-1/2 z-30 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2.5 rounded-full px-4 py-2.5 text-[13px] text-soft">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-flare" aria-hidden />
      {t("load.scene")}
    </div>
  );
}
