import { useEffect } from "react";
import { useUi } from "@/store/ui";

/** Suspense fallback inside the canvas: tells the interface a scene is still downloading. */
export function SceneLoading() {
  useEffect(() => {
    useUi.setState({ loading: true });
    return () => useUi.setState({ loading: false });
  }, []);
  return null;
}
