/**
 * The sounds a live show has that a record doesn't: the crowd, a riser under the build, a low hit on the
 * drop, and the desk closing the top end for two beats before it. All synthesized here. The song itself is
 * untouched except for that filter, and with live sound off nothing is connected at all.
 */
import type { Cue } from "./plan";

export interface Desk {
  context: AudioContext;
  /** Where extra sounds go in: after the song's own processing, before the volume. */
  out: AudioNode;
  /** Close (0..1) or open (0) the filter on the song over some seconds. */
  shut(amount: number, seconds: number): void;
  /** Take the song down (0..1) for some seconds, so that the crowd can have it. */
  dip(amount: number, seconds: number): void;
}

export class LiveSound {
  level = 0.7;
  private noise: AudioBuffer;
  private bus: GainNode;
  private crowd: GainNode;
  private stopBed: () => void;

  constructor(private desk: Desk) {
    const c = desk.context;
    this.noise = c.createBuffer(2, c.sampleRate * 4, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = this.noise.getChannelData(ch); let b = 0; for (let i = 0; i < d.length; i++) { b = b * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = b; } }
    this.bus = c.createGain(); this.bus.gain.value = this.level; this.bus.connect(desk.out);
    // the field: noise pushed through the shapes a mouth makes, swelling at different speeds so it never sounds like hiss
    this.crowd = c.createGain(); this.crowd.gain.value = 0; this.crowd.connect(this.bus);
    const src = c.createBufferSource(); src.buffer = this.noise; src.loop = true;
    const lfos: OscillatorNode[] = [];
    for (const [f, q, g, rate] of [[430, 1.6, 0.5, 0.23], [820, 2.2, 0.42, 0.31], [1250, 2.6, 0.24, 0.17], [2600, 2, 0.08, 0.41]]) {
      const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = f; bp.Q.value = q;
      const a = c.createGain(); a.gain.value = g; const lfo = c.createOscillator(); lfo.frequency.value = rate; const depth = c.createGain(); depth.gain.value = g * 0.4; lfo.connect(depth); depth.connect(a.gain); lfo.start(); lfos.push(lfo);
      src.connect(bp); bp.connect(a); a.connect(this.crowd);
    }
    src.start();
    this.stopBed = () => { src.stop(); lfos.forEach((l) => l.stop()); };
  }

  /** The crowd under the song: louder when it is quiet, and gone when the song stops. */
  bed(level: number): void { this.crowd.gain.setTargetAtTime(level * 0.05, this.desk.context.currentTime, 0.6); }

  play(cue: Cue): void {
    const c = this.desk.context, t = c.currentTime, g = c.createGain(); g.connect(this.bus);
    this.bus.gain.setTargetAtTime(this.level, t, 0.05);
    const hiss = (dur: number) => { const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; s.start(t, Math.random() * 3); s.stop(t + dur + 0.1); s.onended = () => g.disconnect(); return s; };
    switch (cue.kind) {
      case "riser": { const f = c.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 2.5; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(5200, t + cue.dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.1 * cue.level, t + cue.dur * 0.95); g.gain.linearRampToValueAtTime(0, t + cue.dur); hiss(cue.dur).connect(f); f.connect(g); break; }
      case "sub": { const o = c.createOscillator(); o.frequency.setValueAtTime(62, t); o.frequency.exponentialRampToValueAtTime(31, t + 0.7); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.32 * cue.level, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5); o.connect(g); o.start(t); o.stop(t + 1.6); o.onended = () => g.disconnect(); break; }
      case "roar": { const f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 900; f.Q.value = 0.7; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.085 * cue.level, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + cue.dur); f.frequency.linearRampToValueAtTime(1300, t + 0.6); f.frequency.linearRampToValueAtTime(700, t + cue.dur); hiss(cue.dur).connect(f); f.connect(g); break; }
      case "hush": g.disconnect(); this.desk.shut(cue.level, cue.dur); break;
      case "choir": { this.desk.dip(0.8 * cue.level, cue.dur); for (const f0 of [196, 247, 294]) { const o = c.createOscillator(), v = c.createBiquadFilter(), w = c.createOscillator(), wd = c.createGain(); o.type = "sawtooth"; o.frequency.value = f0; w.frequency.value = 4.5 + f0 / 200; wd.gain.value = 5; w.connect(wd); wd.connect(o.frequency); v.type = "bandpass"; v.frequency.value = 700 + f0; v.Q.value = 1.4; o.connect(v); v.connect(g); for (const x of [o, w]) { x.start(t); x.stop(t + cue.dur + 0.4); } o.onended = () => g.disconnect(); } g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.35); g.gain.setValueAtTime(0.05, t + Math.max(0.4, cue.dur - 0.1)); g.gain.exponentialRampToValueAtTime(0.0001, t + cue.dur + 0.3); break; }
      default: if (!this.joke(cue.kind, g, t, hiss)) g.disconnect();
    }
  }

  /** The noises jokes make. */
  private joke(kind: string, g: GainNode, t: number, hiss: (dur: number) => AudioBufferSourceNode): boolean {
    const c = this.desk.context;
    /** One voice sliding through some notes: [seconds in, hertz]. */
    const slide = (type: OscillatorType, vol: number, at: number, ...notes: [number, number][]) => { const o = c.createOscillator(), a = c.createGain(), end = notes[notes.length - 1][0]; o.type = type; o.frequency.setValueAtTime(notes[0][1], t + at); for (const [s, f] of notes.slice(1)) o.frequency.exponentialRampToValueAtTime(f, t + at + s); a.gain.setValueAtTime(0.0001, t + at); a.gain.exponentialRampToValueAtTime(vol, t + at + 0.015); a.gain.setValueAtTime(vol, t + at + Math.max(0.02, end - 0.05)); a.gain.exponentialRampToValueAtTime(0.0001, t + at + end); o.connect(a); a.connect(g); o.start(t + at); o.stop(t + at + end + 0.05); o.onended = () => a.disconnect(); };
    const puff = (vol: number, at: number, dur: number, from: number, to: number) => { const f = c.createBiquadFilter(), a = c.createGain(), n = hiss(at + dur + 0.1); f.type = "bandpass"; f.Q.value = 0.8; f.frequency.setValueAtTime(from, t + at); f.frequency.exponentialRampToValueAtTime(to, t + at + dur); a.gain.setValueAtTime(0.0001, t); a.gain.setValueAtTime(0.0001, t + at); a.gain.exponentialRampToValueAtTime(vol, t + at + 0.03); a.gain.exponentialRampToValueAtTime(0.0001, t + at + dur); n.connect(f); f.connect(a); a.connect(g); };
    const quack = (at: number) => slide("sawtooth", 0.09, at, [0, 420], [0.04, 620], [0.17, 330]);
    switch (kind) {
      case "duck": quack(0); quack(0.26); quack(0.62); break;
      case "heads": slide("sine", 0.16, 0, [0, 140], [0.45, 760], [0.55, 640]); break;
      case "moon": slide("sine", 0.09, 0, [0, 880], [2.2, 110]); slide("triangle", 0.05, 0.1, [0, 660], [2.4, 90]); break;
      case "flip": slide("triangle", 0.12, 0, [0, 300], [0.7, 900], [1.4, 260]); break;
      case "ufo": for (let i = 0; i < 9; i++) slide("sine", 0.07, i * 0.24, [0, 520], [0.12, 780], [0.24, 520]); break;
      case "sneeze": puff(0.10, 0.2, 1.1, 300, 1600); break;
      case "achoo": puff(0.6, 0, 0.9, 2600, 260); slide("sawtooth", 0.18, 0, [0, 240], [0.35, 62]); break;
      case "slip": slide("sine", 0.14, 0, [0, 420], [0.28, 1500], [0.7, 190]); break;
      case "thud": slide("sine", 0.45, 0, [0, 120], [0.22, 38]); puff(0.12, 0, 0.25, 500, 120); break;
      case "chase": for (let i = 0; i < 8; i++) slide("square", 0.03, i * 0.22, [0, i % 2 ? 1900 : 2300], [0.11, i % 2 ? 1950 : 2250]); break;
      case "balls": case "boing": slide("sine", 0.2, 0, [0, 170], [0.1, 420], [0.26, 230]); break;
      case "left": slide("triangle", 0.12, 0, [0, 659], [0.25, 657]); slide("triangle", 0.12, 0.3, [0, 523], [0.5, 521]); break;
      case "blizzard": puff(0.25, 0, 0.7, 700, 3000); break;
      case "effects": for (let i = 0; i < 6; i++) slide("sine", 0.08, i * 0.13, [0, 300 + i * 170], [0.1, 520 + i * 190]); break;
      case "punch": puff(0.5, 0, 0.09, 1700, 500); slide("sine", 0.5, 0, [0, 190], [0.12, 55]); break;
      case "swing": puff(0.16, 0, 0.3, 500, 1900); break;
      case "smash": puff(0.4, 0, 0.12, 5200, 3000); for (let i = 0; i < 9; i++) slide("sine", 0.045, 0.015 + i * 0.032 * (1 + (i % 3) * 0.4), [0, 2300 + ((i * 977) % 3100)], [0.12, 2200 + ((i * 977) % 3100)]); break;
      case "brawl": for (let i = 0; i < 3; i++) slide("triangle", 0.13, i * 0.17, [0, 1245], [0.16, 1240]); break; // round one
      case "two": for (let i = 0; i < 2; i++) slide("triangle", 0.12, i * 0.2, [0, 988], [0.18, 984]); break;
      case "leak": slide("sine", 0.10, 0, [0, 900], [0.35, 320]); puff(0.05, 2.2, 1.6, 3200, 2500); break;
      case "whale": slide("sine", 0.17, 0, [0, 95], [1.2, 210], [2.1, 150], [3.6, 70]); slide("triangle", 0.05, 0.5, [0, 380], [1.4, 640], [2.6, 300]); break;
      case "lanterns": [523, 659, 784, 1047, 1319].forEach((n, i) => slide("sine", 0.07, i * 0.22, [0, n], [1.2, n * 0.998])); break;
      case "waltz": [392, 659, 659, 349, 587, 587].forEach((n, i) => slide("triangle", 0.08, i * 0.3, [0, n], [0.28, n * 0.999])); break;
      case "shove": puff(0.10, 0, 0.22, 900, 250); break;
      default: return false;
    }
    setTimeout(() => g.disconnect(), 4000); return true;
  }

  dispose(): void { this.stopBed(); this.desk.shut(0, 0); this.desk.dip(0, 0); const b = this.bus; b.gain.setTargetAtTime(0, this.desk.context.currentTime, 0.05); setTimeout(() => b.disconnect(), 400); }
}
