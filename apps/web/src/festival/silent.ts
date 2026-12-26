/** A song's show without its sound: the saved analysis against a clock you can put anywhere. For the lab and for tests. */
import type { ShowScript } from "./analysis/analyze";
import { ScriptDriver } from "./scriptDriver";
import { emptyState, type ShowSource, type ShowState } from "./types";

export class SilentSong implements ShowSource {
  t = 0;
  playing = true;
  private s = emptyState();
  private driver: ScriptDriver;
  constructor(readonly label: string, readonly script: ShowScript) { this.driver = new ScriptDriver(script); }
  update(dt: number): ShowState {
    if (this.playing) this.t = Math.min(this.script.duration, this.t + dt);
    this.s.dt = dt;
    this.s.playing = this.playing;
    this.driver.apply(this.s, this.t, dt, false);
    return this.s;
  }
  start(): void { this.playing = true; }
  stop(): void { this.playing = false; }
  togglePause(): boolean { return (this.playing = !this.playing); }
}

/** The same show, kept in time by the song itself playing out loud. A page may not make a sound until it has been clicked. */
export class HeardSong extends SilentSong {
  private readonly audio: HTMLAudioElement;
  constructor(label: string, script: ShowScript, url: string) {
    super(label, script); this.audio = new Audio(url); this.audio.volume = 0.8;
  }
  override update(dt: number): ShowState {
    this.t = Math.min(this.script.duration, this.audio.currentTime); this.playing = !this.audio.paused;
    const was = this.playing; this.playing = false; const s = super.update(dt); this.playing = was; s.playing = was; return s;
  }
  override start(): void { this.audio.play().catch(() => addEventListener("pointerdown", () => void this.audio.play(), { once: true })); }
  override stop(): void { this.audio.pause(); }
  override togglePause(): boolean { if (this.audio.paused) { this.start(); return true; } this.audio.pause(); return false; }
  seek(t: number): void { this.audio.currentTime = t; }
}
