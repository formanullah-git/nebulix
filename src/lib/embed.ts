/** True when the page runs inside another page's frame (e.g. the Claude preview). */
export function inFrame() {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

type DownloadsApi = { save: (r: { filename: string; data: Blob }) => Promise<{ status: string }> };
type ClaudeHost = { use?: (name: string) => Promise<unknown> };

/** The Claude viewer's file-saving capability, when this page is shown inside it. */
export async function hostDownloads(): Promise<DownloadsApi | null> {
  const host = (window as unknown as { claude?: ClaudeHost }).claude;
  if (!host?.use) return null;
  try {
    return ((await host.use("downloads")) as DownloadsApi | null) ?? null;
  } catch {
    return null;
  }
}
