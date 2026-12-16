import { Component, useMemo, type ReactNode } from "react";
import { useLang } from "@/i18n";

function Message({ body }: { body: string }) {
  const { t } = useLang();
  return (
    <div role="alert" className="absolute inset-0 z-20 grid place-items-center px-6">
      <div className="glass max-w-md rounded-3xl p-6 text-center">
        <h2 className="text-[18px] font-semibold text-star">{t("err.title")}</h2>
        <p className="mt-2 text-[14px] leading-relaxed text-soft">{body}</p>
        <button type="button" onClick={() => window.location.reload()} className="mt-5 min-h-11 rounded-full bg-flare px-6 text-[14px] font-semibold text-void transition hover:brightness-110">
          {t("err.reload")}
        </button>
      </div>
    </div>
  );
}

function CrashMessage() {
  const { t } = useLang();
  return <Message body={t("err.crash")} />;
}

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.error("3D view failed", error);
  }
  render() {
    return this.state.failed ? <CrashMessage /> : this.props.children;
  }
}

/** Shows a clear message instead of a blank page if WebGL 2 is missing or the 3D view crashes. */
export function SceneGuard({ children }: { children: ReactNode }) {
  const { t } = useLang();
  const supported = useMemo(() => {
    try {
      return !!document.createElement("canvas").getContext("webgl2");
    } catch {
      return false;
    }
  }, []);
  if (!supported) return <Message body={t("err.webgl")} />;
  return <Boundary>{children}</Boundary>;
}
