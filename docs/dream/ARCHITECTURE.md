# The Dream Journey: how it works

Rodeo is played as one continuous dream. Each of its sixteen songs is a separate world with its own physical law, and when a song ends you fall through a hole into the next one. This page explains how it is built, what has been measured, and what has not been proven. The meaning of each world is in [RODEO-BIBLE.md](RODEO-BIBLE.md).

## The main idea

**The picture is a function of the song's position.** Nothing in a world adds up from frame to frame. Given a song and a second, the engine works out the same scene however you got there: playing, seeking, pausing, or coming back after leaving.

That one rule is what makes the rest simple. There is no second clock to drift, no state to repair after a seek, and any moment can be drawn again to look at it.

```
player (the app's only audio element)
  │  position, song, next song, playing, output delay
  ▼
Now      what the player says, minus the time sound takes to reach your ears
Clock    fills in between the player's reports; the player always wins
  ▼
Fall ──────────► which two worlds, how far through the hole
Timeline ──────► how much of everything at this second (the written story)
SongMap  ──────► beat, energy, voice at this second (the analysed song)
Ways     ──────► distance travelled, added up once when the song loads
  ▼
Live × 1 or 2    a world, standing
  ▼
Stage            two pictures → hole → glow → grade → flash guard → screen
```

## Following the music

| Problem | What is done |
| --- | --- |
| Browsers report the position unevenly | `Clock` runs on with the frames and leans toward the player. More than 0.22 s apart counts as a seek, and it jumps. |
| Bluetooth and sound cards are late | The browser's own output delay is subtracted (`outputLatency` + `baseLatency`). |
| Speed that depends on loudness needs a running total | `Ways` adds up the whole song once at 10 Hz. Any second is then a lookup. |
| Files start a second or two apart | A cue written for a drop or a section moves to the nearest one found in that recording, 5 s at most. |
| Songs that were never analysed | The written timeline still plays, stretched to the file's length. |
| Crossfade | The fall begins that many seconds earlier. |

**Cue times are authored estimates.** They come from the station's analysis of one set of files. Nobody has checked them by ear against the full album, so nothing in the code claims they are exact.

## Drawing

- **Renderer:** `WebGLRenderer`, three.js r180. The three.js manual still calls `WebGPURenderer` experimental, and it does not accept the custom shader materials used here ([manual](https://threejs.org/manual/#en/webgpurenderer)).
- **Two worlds only while falling.** Each is drawn to its own half-float picture. One shader cuts the hole, in one of 17 shapes. The second picture is let go when the fall is over.
- **Repeated things are instanced** ([InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html)), so a world takes about 25 to 60 draw calls.
- **Motion is in the shaders:** fur, water, cards, caterpillar legs. The computer's processor only places things.
- **The next world is built while nobody is looking**, one piece a frame, so its shaders and shapes are ready before the hole opens.
- **Flash guard is last.** With the photosafe setting on it sees the finished picture, whatever a world does.

## The things in it

Every object is modelled by a Blender script in `art/dream`, which also saves an editable `.blend` for each world. The export is a small binary of our own: whole-number positions, normals and paint numbers, stored as differences and compressed. All sixteen worlds, the shared `night` pack and the `vice` pack are 3.8 MB on disk. Colours are named paints, so a world can recolour without a new export.

[GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) was the other choice. Our format won because every world paints its objects with its own shader, so glTF's materials would have been thrown away.

## Stories

All sixteen worlds are built the same way.

- **A route, not a loop.** `path.ts` holds the places the camera goes and the song second it is there. Nothing comes round again. The recording's own drops pull the route into time, so a different master still lands on the beat.
- **A story.** A song's chapters are its timeline in `rodeo.ts`. What stands where is in `worlds/`, one file a song.
- **Shared things.** One pack, `night`, holds the figures and objects several worlds use: hoods, crows, crosses, horses, dead trees. A world asks for only the pieces it needs.

## What is on the table

Fourteen of the songs are dressed a second time, by `draw/dose.ts`. It wraps a finished world and adds scenes of its own along the same route: cups being poured, pills falling, smoke, blades, skulls, bones, a heart, eyes, snakes. The scenes are in `worlds/doses.ts` as `[from, to, what is there]`. Each is seen once and no two songs share one. 90210 and Antidote were built with theirs in them.

The things are 23 Blender models in the `vice` pack (`art/dream/things_g.py`). Nobody is ever shown using any of them.

| | Everybody | With 18+ on |
| --- | --- | --- |
| Cups, pills, smoke, blades, bones, blood | yes | yes |
| Needles, powder, a spoon, a rolled note | no | yes |
| The words | strong ones masked | as sung |

18+ is one setting for the festival and the dream (`vice` in `festival/prefs.ts`). It is off until somebody turns it on, and the page the dream is entered from has the switch. `doses.test.ts` checks that every scene uses things that exist, happens inside its song, and leaves something to see with 18+ off.

## Words control it

```
lyrics service ──► the words and roughly when each line starts   (while the song plays, never kept)
times/<song>.json ► when every word really lands                 (numbers only, shipped with the app)
        ▼
words.ts    phrases: each word with its second, its length and how loud it was
        ├──► setting.ts + say.ts   letters standing in the scene
        ├──► drive.ts              one push per word: how hard, held or quick, or silence
        │         ▼
        │      camera jolt · a ring over the picture · objects near the voice
        └──► spelt()               every letter said so far, for a thing made of them
```

- **Where the words come from.** The app's own lyrics service. None are in the code, the docs or the repository. If the service has none, or lyrics are switched off, the world plays without them.
- **When they land.** `art/dream/words.py` lifts the voice out of a recording and lays the known words along it, on one computer, once. Only the times are kept. The app matches a line to its numbers by when it starts and how many words it has. A line that does not match is timed by a guess from its syllables, so a different version of the lyrics still plays.
- **When the service is late.** Different copies of a song get different line times from the service, and some are seconds out. `fit.ts` lines the service's lines up with the measured ones by their shape (how many words, in what order) and uses the measured second. On one copy of 90210, 42 of 60 lines had been up to 2.5 s late; after it the worst was 0.00 s from the measured time.
- **By hand and by itself.** Twenty-five to forty moments a song are written by hand in a world's `moves`, by time only. Every other word moves the world by how it was said, with that world's own `feel`.
- **A body made of letters.** `spell(p)` in a world's shader gives the distance to the edge of a letter at any point, so any surface can be cut out of what has been said. The giant in 90210 at 1:17 is made that way. A new letter goes over the oldest and the others stay still.
- **A voice for each place.** `voices` says how words look and arrive from a given second on: neon, bone, ember, painted, solid; as a poster, an arc, a helix, a rush.

## Being high

The picture passes through one more step before the screen. Each effect is a number from 0 that a chapter or a moment sets.

| Name | What it does |
| --- | --- |
| `two` | double sight |
| `trail`, `melt`, `tunnel` | light that stays behind, runs, or is pulled into the middle |
| `swim` | space that breathes |
| `fold` | the edges of the view fold in on themselves; the middle stays readable |
| `vein` | crawling lines where the light is equally bright |
| `xray` | nothing left but edges |

All of them are 0 under reduced motion.

## Flashing

Two things keep it down. A word flying at you dissolves before it fills the screen. And the flash guard watches 64 by 36 patches of the finished picture and holds down any that keep going from dark to bright. For the dream it also watches deep red, which has a stricter limit, and leans red toward ember in patches that would break it. The festival's own guard is unchanged.

## In the app

- `DreamLayer` sits beside the festival's layer and loads nothing until somebody goes in. The two never draw together.
- Going in adds an entry to the browser's history, so Back is the way out on a phone too. Each visit has its own name, so an entry left from before a reload can never trap anybody inside.
- React hears about song changes and when to show the controls. It is not told about frames.
- While inside, the page behind is `inert`: keys and screen readers stay in the dream.
- Leaving disposes of every world and gives the graphics context back. The music carries on.

## When things go wrong

| Case | Result |
| --- | --- |
| No WebGL | The same journey as pictures of the worlds, one melting into the next |
| Graphics context lost | Rebuilt at the same second, twice; after that, pictures |
| Reduced motion, or the app's Motion setting turned down | No fly-throughs: slow dissolves and gentle cameras |
| World file fails to load | The last world stays, and it is asked for again |
| Song that isn't on the album | A quiet space outside the cover, until an album song plays |
| Hidden tab | No drawing |

## Measured

All on one Windows PC with an RTX 4060, 30 December 2026, with 18+ on, which is the busiest version.

### Speed and flashing

Speed is the time for one frame at 1920 × 1080, including waiting for the graphics card: the median of 18 frames, at four or five moments in each song. Flashing is the largest part of the picture that flashed more than three times in any one second, with the whole song read at 30 pictures a second on a 32 by 18 grid, words on. The usual limit is 25%.

| World | ms a frame | Bright flashes | Red flashes |
| --- | --- | --- | --- |
| Pornography | 2.5 to 3.6 | 20% | 9% |
| Oh My Dis Side | 2.6 to 5.3 | 21% | 1% |
| 3500 | 6.1 to 10.4 | 14% | 23% |
| Wasted | 2.3 to 2.6 | 22% | 4% |
| 90210 | 2.7 to 4.4 | 9% | 9% |
| Pray 4 Love | 2.3 to 5.0 | 9% | 5% |
| Nightcrawler | 2.0 to 2.9 | 9% | 1% |
| Piss on Your Grave | 3.0 to 4.0 | 23% | 6% |
| Antidote | 2.3 to 3.0 | 19% | 3% |
| Impossible | 3.2 to 4.7 | 14% | 1% |
| Maria I'm Drunk | 2.4 to 3.9 | 17% | 1% |
| Flying High | 3.9 to 6.4 | 12% | 9% |
| I Can Tell | 3.5 to 6.3 | 15% | 6% |
| Apple Pie | 3.2 to 3.5 | 14% | 15% |
| Ok Alright | 2.5 to 4.1 | 20% | 10% |
| Never Catch Me | 3.8 to 6.2 | 21% | 17% |

At 60 frames a second there are 16.7 ms to spend, and at 144 there are 6.9. 3500 is the heavy one, at up to 10 ms (14.5 in an earlier run, deep inside the fur), so a fast screen will see the automatic sharpness control step in there. A fall costs about the sum of its two worlds. The flash meter is our own (`meter()` in the lab page), not a certified test.

### When the words land

Every line of all sixteen songs was measured and none was left to a guess. The aligner also says how sure it is of each word, from 0 to 1. The second number is the level that the least certain fifth of the words fall under.

| Song | Sure | Weakest fifth | Song | Sure | Weakest fifth |
| --- | --- | --- | --- | --- | --- |
| Pornography | .68 | .32 | Antidote | .64 | .15 |
| Oh My Dis Side | .67 | .25 | Impossible | .61 | .14 |
| 3500 | .66 | .22 | Maria I'm Drunk | .49 | .03 |
| Wasted | .68 | .36 | Flying High | .74 | .42 |
| 90210 | .54 | .10 | I Can Tell | .64 | .24 |
| Pray 4 Love | .64 | .22 | Apple Pie | .69 | .37 |
| Nightcrawler | .52 | .05 | Ok Alright | .55 | .09 |
| Piss on Your Grave | .73 | .39 | Never Catch Me | .63 | .21 |

Low numbers come from slurred, layered or heavily tuned singing. Maria I'm Drunk and Nightcrawler are the ones to check by ear first.

### In the running app

- **The words of 90210**, with a copy whose lyrics arrive late: in the running app all 60 lines carry their measured second and follow the player's own clock, where the service was up to 3.3 s behind.
- **In time:** 0.05 s behind the player all the time, which is the output delay being allowed for.
- **Seeking and pausing:** it lands on the right second both ways, and a paused song does not move at all.
- **The fall:** 90210 into Pray 4 Love crossed the change of song without a gap.
- **Leaving:** the layer is gone, the page behind works again and the music carries on.
- **Real speed** (first version of the worlds, not repeated for these): 164 frames a second on a 164 Hz screen, in a visible 549 × 1014 window.

## Not proven yet

- No real phone has run it. Phone layout was checked at 375 × 812 on a computer.
- Nobody has watched all 75 minutes in one sitting.
- Neither the word times nor the cue times have been checked by ear.
- No light, laptop-class graphics card has been measured.
- Firefox and Safari have not been tried.

## Try it

From `apps/web`, run `npm run dev` and open `/app/dream-lab.html?song=90210&t=76&still=1`. Any song, any second. Add `&mute=1` to see it without words. The page is for development and is not in the released app. In the app itself, `chillDream()` in the browser's console says which world is up and what it holds in memory.

Tests: `npx vitest run src/dream`

## Read more

- three.js: [optimising lots of objects](https://threejs.org/manual/#en/optimize-lots-of-objects)
- MDN: [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API), [AnalyserNode](https://developer.mozilla.org/en-US/docs/Web/API/AnalyserNode), [AudioWorklet](https://developer.mozilla.org/en-US/docs/Web/API/AudioWorklet)
- Blender: [glTF export](https://docs.blender.org/manual/en/4.2/addons/import_export/scene_gltf2.html)
