import type { View } from "../scene/createScene";

/** Ce qu'on entend à une étape. */
export interface Mood {
  /** Force du vent, de 0 à 1. */
  wind: number;
  /** Fréquence au-dessus de laquelle tout est étouffé. */
  muffle: number;
  /** On n'entend plus que son cœur. */
  heart: boolean;
}

export interface Sound {
  play(mood: Mood): void;
  /** Gil parle. */
  caw(): void;
  /** Le téléphone prévient. */
  alert(): void;
  stop(): void;
}

const OPEN = 16_000;

export function moodOf(step: string, view: View, paused: boolean): Mood {
  // épuisé : le monde s'éloigne
  if (step === "blurred") return { wind: 0.2, muffle: 260, heart: true };
  // une seule consigne : le calme revient
  if (step === "shade" || step === "wet" || step === "drink") {
    return { wind: 0.03, muffle: OPEN, heart: false };
  }
  const inTent = view.place === "night";
  const wind = 0.45 + 0.55 * (view.wind ?? 0);
  return {
    wind: paused ? wind * 0.25 : wind,
    muffle: inTent || view.place === "shelter" ? 700 : OPEN,
    heart: false,
  };
}

/** Tout est fabriqué ici : aucun fichier à télécharger. À appeler pendant un clic. */
export function createSound(): Sound {
  const ctx = new AudioContext();
  const master = new GainNode(ctx, { gain: 0 });
  master.connect(ctx.destination);
  master.gain.setTargetAtTime(0.8, ctx.currentTime, 0.3);

  // le vent : un souffle grave, dont la hauteur et la force changent sans cesse
  const noise = ctx.createBuffer(1, ctx.sampleRate * 8, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const air = new AudioBufferSourceNode(ctx, { buffer: noise, loop: true });
  const tone = new BiquadFilterNode(ctx, { type: "bandpass", frequency: 380, Q: 0.8 });
  const gust = new GainNode(ctx, { gain: 0.7 });
  const wind = new GainNode(ctx, { gain: 0 });
  const muffle = new BiquadFilterNode(ctx, { type: "lowpass", frequency: OPEN });
  air.connect(tone).connect(gust).connect(wind).connect(muffle).connect(master);
  const sway = (frequency: number, depth: number, target: AudioParam) => {
    const wave = new OscillatorNode(ctx, { frequency });
    wave.connect(new GainNode(ctx, { gain: depth })).connect(target);
    wave.start();
  };
  sway(0.11, 0.2, gust.gain);
  sway(0.27, 0.1, gust.gain);
  sway(0.07, 140, tone.frequency);
  sway(0.19, 60, tone.frequency);
  air.start();

  /** Une note qui glisse de `from` à `to` et s'éteint. */
  const note = (
    type: OscillatorType,
    [from, to]: [number, number],
    volume: number,
    seconds: number,
    delay = 0,
    through: AudioNode = master,
  ) => {
    const t = ctx.currentTime + delay;
    const source = new OscillatorNode(ctx, { type, frequency: from });
    const gain = new GainNode(ctx, { gain: 0 });
    source.frequency.setValueAtTime(from, t);
    source.frequency.exponentialRampToValueAtTime(to, t + seconds);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    source.connect(gain).connect(through);
    source.start(t);
    source.stop(t + seconds);
  };

  // la gorge de Gil : un son râpeux, qui ne laisse passer que le milieu
  const throat = new BiquadFilterNode(ctx, { type: "bandpass", frequency: 1250, Q: 1.3 });
  const rasp = new GainNode(ctx, { gain: 0.6 });
  const rattle = new OscillatorNode(ctx, { type: "square", frequency: 58 });
  rattle.connect(new GainNode(ctx, { gain: 0.4 })).connect(rasp.gain);
  rattle.start();
  throat.connect(rasp).connect(master);

  let heart = 0;
  const beat = () => {
    note("triangle", [125, 62], 0.6, 0.17);
    note("triangle", [110, 55], 0.4, 0.19, 0.24);
  };

  const onVisibility = () => void (document.hidden ? ctx.suspend() : ctx.resume());
  document.addEventListener("visibilitychange", onVisibility);

  return {
    play(mood) {
      const now = ctx.currentTime;
      wind.gain.setTargetAtTime(mood.wind * 1.65, now, 0.8);
      muffle.frequency.setTargetAtTime(mood.muffle, now, 0.5);
      clearInterval(heart);
      if (mood.heart) {
        beat();
        heart = window.setInterval(beat, 950);
      }
    },
    caw() {
      note("sawtooth", [560, 400], 0.95, 0.26, 0, throat);
      note("sawtooth", [530, 350], 0.85, 0.34, 0.32, throat);
    },
    alert() {
      note("triangle", [880, 880], 0.35, 0.16);
      note("triangle", [1175, 1175], 0.35, 0.28, 0.17);
    },
    stop() {
      clearInterval(heart);
      document.removeEventListener("visibilitychange", onVisibility);
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      setTimeout(() => void ctx.close(), 500);
    },
  };
}
