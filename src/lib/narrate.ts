/** Guided-tour narration with the device's own text-to-speech voices (English). */
const synth = () => (typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null);

export function voiceFor(): SpeechSynthesisVoice | null {
  const s = synth();
  if (!s) return null;
  const voices = s.getVoices();
  const want = ["en-GB", "en-US", "en"];
  for (const w of want) {
    const v = voices.find((x) => x.lang.replace("_", "-").toLowerCase().startsWith(w.toLowerCase()));
    if (v) return v;
  }
  return null;
}

/** Calls back when the list of voices is known (it loads asynchronously in most browsers). */
export function onVoices(cb: () => void) {
  const s = synth();
  if (!s) return () => {};
  cb();
  s.addEventListener?.("voiceschanged", cb);
  return () => s.removeEventListener?.("voiceschanged", cb);
}

export function speak(text: string) {
  const s = synth();
  const voice = voiceFor();
  if (!s || !voice) return;
  s.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = voice.lang;
  u.rate = 1;
  s.speak(u);
}

export const stopSpeaking = () => synth()?.cancel();

const KEY = "nebulix.narrate";
export const narrationWanted = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};
export const setNarrationWanted = (on: boolean) => {
  try {
    localStorage.setItem(KEY, on ? "1" : "0");
  } catch {
    /* storage unavailable */
  }
};
