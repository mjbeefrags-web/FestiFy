"""Measures when every word of a song lands, on this computer, and keeps only the numbers.

    python words.py LYRICS_FOLDER OUT_FOLDER KEY=RECORDING [KEY=RECORDING ...]

LYRICS_FOLDER has KEY.json with `synced` lines, as the lyrics service gives them. It stays private and is only read. The
voice is lifted out of the recording (Demucs), the words that are already known are laid along it (Whisper's alignment;
nothing is guessed at or transcribed), and each is moved to where the voice really starts. Out comes KEY.json: for every
line, the second it starts by the service's clock, then for every word how long after that it lands, how long it lasts,
and how loud it is of 100. There is no word in it."""
import json, os, re, sys, time
import numpy as np
sys.stdout.reconfigure(line_buffering=True, encoding="utf8")
RATE, HOP = 16000, 160


def lines_of(lrc):
    out = []
    for raw in lrc.splitlines():
        stamps = re.findall(r"\[(\d+):(\d+(?:\.\d+)?)\]", raw); text = re.sub(r"\[[^\]]*\]", "", raw).strip()
        out += [(int(m) * 60 + float(s), text) for m, s in stamps]
    return sorted(out, key=lambda x: x[0])


def words_of(text):
    """The same words as dream/words.ts makes of it, brackets and all."""
    return [w for w in (re.sub(r"[()\[\]]", "", r) for r in text.split()) if w]


def sound_of(path):
    """Left and right, 44.1 kHz."""
    import av
    with av.open(path) as f:
        to = av.AudioResampler(format="fltp", layout="stereo", rate=44100); parts = [x.to_ndarray() for frame in f.decode(audio=0) for x in to.resample(frame)] + [x.to_ndarray() for x in to.resample(None)]
    return np.concatenate(parts, 1).astype(np.float32)


def voice_of(path, cache):
    """Only the voice, mono, 16 kHz."""
    if os.path.exists(cache): return np.load(cache)
    import torch
    from demucs.apply import apply_model
    from demucs.pretrained import get_model
    model = get_model("04573f0d"); model.eval();  # the one of the four that was trained for the voice
    l, r = sound_of(path)
    x = torch.from_numpy(np.stack([l, r])); mean, std = x.mean(), x.std() + 1e-6
    with torch.no_grad(): v = apply_model(model, ((x - mean) / std)[None], shifts=0, split=True, overlap=.15, device="cpu")[0, model.sources.index("vocals")] * std
    import torch.nn.functional as F
    m = v.mean(0); n = int(len(m) * RATE / 44100); spec = torch.fft.rfft(m); keep = n // 2 + 1; m = torch.fft.irfft(spec[:keep], n=n) * (n / len(m)); out = m.numpy().astype(np.float32); np.save(cache, out); return out


def envelope(v):
    n = len(v) // HOP; e = np.sqrt((v[:n * HOP].reshape(n, HOP) ** 2).mean(1) + 1e-12); return e


class Aligner:
    def __init__(self):
        from faster_whisper import WhisperModel
        from faster_whisper.tokenizer import Tokenizer
        self.m = WhisperModel(os.path.join(os.environ.get("TIMING", "."), "medium"), device="cpu", compute_type="int8", cpu_threads=max(4, (os.cpu_count() or 8) - 4)); self.t = Tokenizer(self.m.hf_tokenizer, self.m.model.is_multilingual, "transcribe", "en")

    def run(self, v, a, b, words):
        """Second each word starts and stops between a and b, or None."""
        a = max(0, a); clip = v[int(a * RATE):int(b * RATE)]; feats = self.m.feature_extractor(clip); frames = min(3000, len(clip) // HOP); f = np.zeros((feats.shape[0], 3000), np.float32); f[:, :min(3000, feats.shape[1])] = feats[:, :3000]
        said = [re.sub(r"[^\w' .,?!-]", "", w) or "uh" for w in words]; toks = [self.t.encode(" " + w) for w in said]; got = self.m.find_alignment(self.t, [[x for t in toks for x in t]], self.m.encode(f), frames)[0]
        # back from the tokens to the words that went in, whatever it split them into
        first, last, prob = [], [], []; spans = []; k = 0
        for g in got: spans.append((k, k + len(g["tokens"]), g)); k += len(g["tokens"])
        k = 0
        for t in toks:
            mine = [g for s, e, g in spans if s < k + len(t) and e > k]; k += len(t)
            if not mine: return None
            first.append(a + float(mine[0]["start"])); last.append(a + float(mine[-1]["end"])); prob.append(float(np.mean([g["probability"] for g in mine])))
        return first, last, prob


def measure(key, path, lyrics, out, cache, al):
    t0 = time.time(); v = voice_of(path, os.path.join(cache, key + ".npy")); e = envelope(v); db = 20 * np.log10(e + 1e-6); rise = np.maximum(0, np.convolve(db, [1, 1, 1, 0, -1, -1, -1], "same") / 3); dur = len(v) / RATE; sep = time.time() - t0
    lines = lines_of(json.load(open(os.path.join(lyrics, key + ".json"), encoding="utf8"))["synced"]); sung = [(i, t, words_of(x)) for i, (t, x) in enumerate(lines) if words_of(x)]; nexts = {i: (lines[i + 1][0] if i + 1 < len(lines) else dur) for i, _, _ in sung}
    got = {}
    def put(group, off, before=.7, after=.7):
        a, b = group[0][1] + off - before, min(dur, nexts[group[-1][0]] + off + after, group[-1][1] + off + 26); ws = [w for g in group for w in g[2]]; r = al.run(v, a, b, ws)
        if not r: return
        k = 0
        for i, t, w in group: got[i] = tuple(x[k:k + len(w)] for x in r); k += len(w)
    groups, g = [], []
    for s in sung:
        if g and nexts[s[0]] - g[0][1] > 23: groups.append(g); g = []
        g.append(s)
    if g: groups.append(g)
    for g in groups: put(g, 0)
    off = float(np.median([got[i][0][0] - t for i, t, _ in sung if i in got])); again = 0
    # a line that came out nowhere near where it should be is done again by itself, with less room to go wrong
    for s in sung:
        i, t, w = s; r = got.get(i); room = nexts[i] - t
        if r is None or abs(r[0][0] - t - off) > .9 or r[1][-1] > nexts[i] + off + 1.2 or np.mean(r[2]) < .12: put([s], off, .35, .35); again += 1
    quiet = np.percentile(db, 20); loud = np.percentile(db[db > quiet + 6], 92) if (db > quiet + 6).any() else 0; rows, shaky, lead = [], 0, []
    for i, t, w in sung:
        r = got.get(i)
        if r is None or abs(r[0][0] - t - off) > 1.6: shaky += 1; continue
        st, en, pr = map(list, r); row = [round(t, 2)]; last = -9
        for k in range(len(w)):
            # onto the onset itself: the steepest rise of the voice close by
            c = int(st[k] * 100); lo, hi = max(0, c - 9), min(len(rise), c + 12); s0 = st[k]
            if hi > lo + 2: near = rise[lo:hi] * np.exp(-((np.arange(lo, hi) - c) / 9.) ** 2); j = int(near.argmax()); s0 = (lo + j) / 100 if near[j] > 3 else st[k]
            s0 = max(s0, last + .05); last = s0; st[k] = s0
        for k in range(len(w)):
            stop = st[k + 1] if k + 1 < len(w) else nexts[i] + off + .3; e0 = min(max(en[k], st[k] + .06), stop)
            # held for as long as the voice goes on, up to the next word
            x = int(e0 * 100); top = db[int(st[k] * 100):max(int(st[k] * 100) + 6, x)]; peak = top.max() if len(top) else -60
            while x < min(len(db), int(stop * 100)) and db[x] > peak - 14 and db[x] > quiet + 8: x += 1
            e0 = max(e0, min(stop, x / 100)); row += [round(st[k] - t, 2), round(e0 - st[k], 2), int(np.clip(100 * (1 + (peak - loud) / 24), 5, 100))]
        lead.append(st[0] - t); rows.append(row)
    os.makedirs(out, exist_ok=True); json.dump(rows, open(os.path.join(out, key + ".json"), "w"), separators=(",", ":"))
    p = np.concatenate([got[i][2] for i, _, _ in sung if i in got]); held = sum(1 for r in rows for d in r[2::3] if d > .62)
    print(f"{key}: {len(rows)}/{len(sung)} lines, {sum((len(r) - 1) // 3 for r in rows)} words, {again} done twice, {shaky} left to guess; sure {p.mean():.2f} (a fifth under {np.percentile(p, 20):.2f}); starts {off:+.2f}s from the service, spread {np.std(lead):.2f}; {held} held; {sep:.0f}s + {time.time() - t0 - sep:.0f}s")


if __name__ == "__main__":
    lyrics, out, *jobs = sys.argv[1:]; cache = os.path.join(os.environ.get("TIMING", "."), "voices"); os.makedirs(cache, exist_ok=True); al = Aligner()
    for j in jobs:
        key, path = j.split("=", 1)
        try: measure(key, path, lyrics, out, cache, al)
        except Exception as x: print(key, "FAILED", type(x).__name__, str(x)[:200])
