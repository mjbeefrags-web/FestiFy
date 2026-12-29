/** What the player says, put the way the journey wants it. The player is the only clock: this keeps none of its own, except once the music is over. */
export interface Playing { /** Changes when the song does. */ id: string; key: string | null; next: string | null; time: number; duration: number; /** Seconds before the end that the next song takes over. */ early: number; playing: boolean; rate: number }

export interface Said {
  /** The player's name for what it plays, and which worlds that song and the next one have. */
  song: string | null; key: string | null; next: string | null;
  time: number; /** How long sound takes from the player to your ears. */ late: number;
  length: number; /** What the library says it is, for as long as the file hasn't. */ guess: number | null;
  /** The crossfade setting, in seconds. */ fade: number; /** Nothing comes after it. */ last?: boolean;
  playing: boolean; rate: number; ended: boolean;
}

export class Now {
  private over = 0; private ends = 0;
  at(s: Said, dt: number): Playing {
    if (s.song === null) return { id: "none", key: null, next: null, time: 0, duration: 0, early: 0, playing: false, rate: 1 };
    if (s.ended) { this.over = this.over ? this.over + dt : 1e-3; if (this.over === 1e-3) this.ends++; return { id: `end${this.ends}`, key: null, next: null, time: this.over, duration: 0, early: 0, playing: true, rate: 1 }; }
    this.over = 0; const duration = Number.isFinite(s.length) && s.length > 0 ? s.length : s.guess ?? 0;
    return { id: s.song, key: s.key, next: s.next, time: Math.max(0, s.time - s.late), duration, early: s.fade > 0 && !s.last && duration >= s.fade * 4 ? s.fade : 0, playing: s.playing, rate: s.rate };
  }
}
