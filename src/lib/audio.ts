/**
 * Generative ambient score (WebAudio, no audio files): a slow, detuned drone
 * chord through a breathing low-pass filter, plus filtered "solar wind" noise.
 * The chord root shifts with the scale so each level of the cosmos has its
 * own colour.
 */
type Voice = { osc: OscillatorNode; gain: GainNode };

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let filter: BiquadFilterNode | null = null;
let voices: Voice[] = [];
let noiseSrc: AudioBufferSourceNode | null = null;
let lfo: OscillatorNode | null = null;

// Root notes (Hz) per scale index: low and spacious as the scale grows.
const ROOTS = [73.42, 65.41, 63.57, 61.74, 55.0, 49.0, 43.65];
const CHORD = [1, 1.5, 2, 2.997, 4.005];

export function startAmbient(scaleIndex: number) {
  if (ctx) return setAmbientScale(scaleIndex);
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0;
  filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 600;
  filter.Q.value = 0.7;
  filter.connect(master);
  master.connect(ctx.destination);

  // Slow filter "breathing".
  lfo = ctx.createOscillator();
  lfo.frequency.value = 0.045;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 260;
  lfo.connect(lfoGain).connect(filter.frequency);
  lfo.start();

  const root = ROOTS[scaleIndex] ?? ROOTS[1];
  voices = CHORD.map((m, i) => {
    const osc = ctx!.createOscillator();
    osc.type = i % 2 ? "triangle" : "sine";
    osc.frequency.value = root * m;
    osc.detune.value = (i - 2) * 4;
    const gain = ctx!.createGain();
    gain.gain.value = 0.22 / (1 + i * 0.6);
    osc.connect(gain).connect(filter!);
    osc.start();
    return { osc, gain };
  });

  // Soft wind: band-passed noise.
  const len = ctx.sampleRate * 4;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  noiseSrc = ctx.createBufferSource();
  noiseSrc.buffer = buf;
  noiseSrc.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 420;
  band.Q.value = 0.6;
  const noiseGain = ctx.createGain();
  noiseGain.gain.value = 0.035;
  noiseSrc.connect(band).connect(noiseGain).connect(master);
  noiseSrc.start();

  master.gain.linearRampToValueAtTime(0.0001, ctx.currentTime);
  master.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 3);
}

export function setAmbientScale(scaleIndex: number) {
  if (!ctx) return;
  const root = ROOTS[scaleIndex] ?? ROOTS[1];
  const t = ctx.currentTime;
  voices.forEach((v, i) => {
    v.osc.frequency.cancelScheduledValues(t);
    v.osc.frequency.setTargetAtTime(root * CHORD[i], t, 1.6);
  });
}

export function stopAmbient() {
  if (!ctx || !master) return;
  const c = ctx;
  master.gain.cancelScheduledValues(c.currentTime);
  master.gain.setTargetAtTime(0, c.currentTime, 0.6);
  window.setTimeout(() => {
    voices.forEach((v) => v.osc.stop());
    noiseSrc?.stop();
    lfo?.stop();
    void c.close();
  }, 2500);
  ctx = null;
  master = null;
  filter = null;
  voices = [];
  noiseSrc = null;
  lfo = null;
}
