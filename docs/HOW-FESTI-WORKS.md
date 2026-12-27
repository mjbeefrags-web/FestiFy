# How Festi works, in small steps

The whole project in 40 small steps, from "what is it" to "how do I change it". Each step is one idea and builds on the
one before, so read from the top and stop whenever you like. No coding knowledge needed.

**Where in the code** lines are for later, when you want to open the real file. Skip them the first time.

| Part | Steps | What you'll understand |
|---|---|---|
| [A. The big picture](#a-the-big-picture) | 1 to 5 | What Festi is and what it's made of |
| [B. The station](#b-the-station) | 6 to 10 | Where your music lives and who may use it |
| [C. Playing a song](#c-playing-a-song) | 11 to 15 | From your click to the sound |
| [D. Getting new songs](#d-getting-new-songs) | 16 to 19 | Search, downloads and playing without a download |
| [E. Suggestions](#e-suggestions) | 20 to 21 | How Festi learns what you like |
| [F. The festival](#f-the-festival) | 22 to 30 | How a song becomes a show |
| [G. Getting it to people](#g-getting-it-to-people) | 31 to 35 | How one push updates every app |
| [H. Changing it yourself](#h-changing-it-yourself) | 36 to 40 | Adding a feature, start to finish |

To look things up: [your links](#your-links), [when something goes wrong](#when-something-goes-wrong),
[where everything lives](#where-everything-lives), [words you'll meet](#words-youll-meet).

---

## A. The big picture

### Step 1. What Festi is

Festi is your own music app. It keeps your songs, finds new ones, plays them, and has a 3D festival you can stand inside
while a song plays.

The difference from Spotify: there's no company in the middle. Your music and your likes are on **your computer**.

### Step 2. The one idea behind everything

One part of Festi **holds the music**. We call it the **station**. Everything you look at is a **screen** that asks the
station for things.

```
                    your computer
              ┌───────────────────────┐
              │      the station      │
              │  songs, covers, likes │
              └──────────┬────────────┘
          ┌──────────────┼──────────────┐
     PC window         phone         browser
```

Think of a restaurant. The station is the kitchen, the screens are the tables. The food is made in one place.

### Step 3. What follows from that

- Like a song on your phone and it's liked on your PC, because there's only one library.
- If the computer is off, the other screens have nothing to ask.
- Your friend's Festi has their own station with their own music. It never sees yours.

### Step 4. The five pieces of the project

| Piece | In plain words | Folder | Written in |
|---|---|---|---|
| **The station** | The kitchen. Keeps songs and answers every request. | `backend/` | Python |
| **The web app** | Everything you see and press, the player, the festival | `apps/web/` | TypeScript, React |
| **The desktop app** | A box with the station and the web app inside | `apps/desktop/` | JavaScript, Electron |
| **The Android app** | A thin window that opens the web app from your station | `apps/android/` | Java |
| **The website** | The public page where people download Festi | `apps/site/` | TypeScript |

There's a sixth folder, `art/`, with the Blender files the 3D models come from.

### Step 5. There is only one set of screens

The PC app, the phone and the browser all show **the same web app**. Change a button once and it changes everywhere.
That's why most of the work happens in `apps/web/`.

> **You now know:** one station, many screens, one web app shown in all of them.

---

## B. The station

### Step 6. Starting up

When you open Festi on your PC, this happens in a few seconds:

1. The desktop app starts the station, a small program with no window.
2. It asks the station "are you ready?" four times a second until it says yes.
3. It opens a window showing the web app, which the station itself hands out.

Closing the window only hides Festi next to the clock, so music and phones keep working. Quit it there and the station
stops too.

*Where in the code: [`server.js`](../apps/desktop/src/server.js) starts it, [`context.py`](../backend/chillstation/context.py)
is everything the station switches on.*

### Step 7. The address

The station answers at `http://127.0.0.1:8765`.

- `127.0.0.1` means "this same computer".
- `8765` is the door number. A computer has thousands of doors so that many programs can listen at once.

So <http://127.0.0.1:8765/app/> opens **your** library, on your PC, while Festi is running. Send it to a friend and it
won't work, because on their computer it means *their* computer.

### Step 8. Asking and answering

Screens and station talk in short questions. The list of allowed questions is called the **API**.

| You do this | The screen asks |
|---|---|
| Open the library | "Give me the library" |
| Press the heart | "Song 42 is liked now" |
| Press play | "Send me the sound of song 42" |

It also goes the other way. Every screen keeps one line open to the station, and the station calls out news on it:
"a download finished", "the library changed". That's why a new song appears everywhere without a refresh.

*Where in the code: one file per topic in [`backend/chillstation/api/`](../backend/chillstation/api). The news line is
[`events.py`](../backend/chillstation/events.py).*

### Step 9. What it remembers

Two kinds of things, kept in two ways:

- **Facts** go in a **database**, one file that works like a set of tables: albums, songs, playlists, every listen,
  downloads, paired phones.
- **Files** go in folders: the music, the covers.

On your PC the database is `%APPDATA%\ChillStation\chillstation.db`. Updating Festi never touches it, because the app
itself is in a different folder.

*Where in the code: [`models.py`](../backend/chillstation/models.py) lists every table.*

### Step 10. Who may come in

- **This computer** is trusted.
- **Your phone** has to pair once. The PC shows a QR code that works one time, for five minutes. After scanning, the
  phone keeps a secret pass, and the station lets it in from then on.
- **Everybody else** is refused, also other websites trying to reach your library through your browser.

At home the phone uses your Wi‑Fi. Away from home you need a private tunnel, which is free:
[REMOTE-ACCESS.md](../REMOTE-ACCESS.md).

*Where in the code: [`security.py`](../backend/chillstation/security.py).*

> **You now know:** the station is a small program on your PC that remembers things and answers questions, but only from
> screens it trusts.

---

## C. Playing a song

### Step 11. From click to sound

1. You press a song. The web app puts it at the front and the rest of the list in the **queue**.
2. It asks the station for the sound.
3. The station sends it in pieces, so it starts before all of it has arrived.
4. Jump to 2:30 and the web app asks for the piece from there.

*Where in the code: [`store.ts`](../apps/web/src/player/store.ts) is the queue,
[`engine.ts`](../apps/web/src/player/engine.ts) makes the sound.*

### Step 12. Making it sound good

Before the sound reaches your speakers it goes through a row of small machines, like pedals on a guitar:

```
song → crossfade → same loudness → equaliser → headphone space → limiter → volume → you
```

- **Same loudness:** old songs are recorded quieter than new ones. Festi measured each song, so it can even them out.
- **Equaliser:** a bit more warmth and air, adjusted to the song if you want.
- **Headphone space:** lets a little of the left ear reach the right, like in a real room.
- **Limiter:** a safety net that stops loud peaks from crackling.

You can switch each one off on the Sound page.

### Step 13. What counts as a listen

After 30 seconds, or half of a short song, the web app tells the station "this was really played". Only then does it count
for your recap and your suggestions. Skipping through ten songs doesn't confuse it.

### Step 14. Lyrics

For songs in your library the station asks a free public lyrics service, LRCLIB. If the lyrics come with times, they
move along with the song.

### Step 15. Playing with no connection

A phone can save songs inside the browser itself. A small helper called a **service worker** sits between the web app and
the network, and hands out the saved copy when there's no connection.

Browsers only allow this on a secure address (one that starts with `https`). The plain address you get at home by scanning
the QR code isn't, so saving songs needs the tunnel from step 10.

*Where in the code: [`sw.js`](../apps/web/public/sw.js).*

> **You now know:** the station sends the song, the web app shapes the sound, and a listen counts after 30 seconds.

---

## D. Getting new songs

### Step 16. Searching

Festi has no song list of its own. When you search, the station asks the public catalogs of Apple Music and Deezer, and
reads Spotify links you paste. They give names, covers and lengths. They don't give the full song.

*Where in the code: [`catalog.py`](../backend/chillstation/services/catalog.py).*

### Step 17. Finding the recording

The station looks for the song on YouTube, takes the first ten results and gives each one points:

| It gains points when | It loses points when |
|---|---|
| The name and the artist match | It says live, remix, slowed, cover, karaoke… and you didn't ask for that |
| It comes from the artist's official music channel | The length is different from the real song |
| The length is right | |

The best one wins. If none is good enough, Festi says so and doesn't guess.

*Where in the code: `score` in [`downloader.py`](../backend/chillstation/services/downloader.py).*

### Step 18. Downloading: keep it

1. Your request goes in a waiting line. Two are done at a time.
2. The recording arrives and is saved as a normal music file.
3. Title, artist, album and cover are added, and it's filed under the right album.
4. The station calls out the news, and it shows up on every screen.

The line is saved in the database. Close Festi halfway and it carries on next time.

*Where in the code: [`jobs.py`](../backend/chillstation/jobs.py) is the waiting line.*

### Step 19. Streaming: just play it

New in 3.6.0. You don't have to download a song to hear all of it.

1. You press play on a song you don't have. The search from step 17 runs, and it already starts when you point at the song.
2. The station passes the sound on to you **while it's still arriving**. The first time takes about 5 to 9 seconds.
3. Meanwhile it fetches **the next three songs in your queue**, so those start at once.
4. These songs go in a **cache**, a shelf for temporary things, not in your library. It holds 1 GB, about 250 songs. When
   it's full, the ones you haven't heard for longest go first. You can clear it in Settings.

| | Streamed | Downloaded |
|---|---|---|
| Plays in full | Yes | Yes |
| Stays for good | No, until the shelf is full | Yes |
| Counts in your recap and suggestions | No | Yes |
| Lyrics | No | Yes |

If the full song can't be found, you get a 30-second preview, when there is one.

*Where in the code: [`streams.py`](../backend/chillstation/services/streams.py) on the station,
[`stream.ts`](../apps/web/src/lib/stream.ts) in the web app.*

> **You now know:** catalogs give the name, a points system finds the recording, and you choose between keeping it and
> only playing it.

---

## E. Suggestions

### Step 20. Learning what you like

It's counting, not artificial intelligence, and it runs on your own computer:

- Every listen is a vote for that artist. Listening longer is a stronger vote. So is a like.
- Votes fade. One from 30 days ago is worth half of one from today.
- Songs you heard in the last few days are pushed down, so you don't get the same ones again.

### Step 21. Using it

From those votes come "Because you listened to…", the mixes, and the songs that follow when your queue runs out. For
music you don't own yet, the station asks the catalogs from step 16 about the artists you like.

*Where in the code: [`recommend.py`](../backend/chillstation/services/recommend.py) explains itself at the top.*

> **You now know:** your listens are votes, votes fade, and the counting happens on your own computer. Only the names
> it looks up go out to the catalogs.

---

## F. The festival

This is the biggest part. The trick: the show isn't a video. It's **drawn live** from what the song does.

```
 the song ──► 1. study it ──► 2. choose a world ──► 3. write the show ──► 4. play and draw it
              beats, drops     colours, sky,          every camera,          up to 165 pictures
              quiet parts      ideas                  light and jump         a second
```

### Step 22. Study the song

The first time, Festi listens to the whole song on your own computer, much faster than playing it. It writes down:

- how fast it is, and the exact time of **every beat**
- the parts: intro, verse, chorus, build-up, drop, quiet part, outro
- where each **drop** lands
- how loud and how bass-heavy each moment is

For a song in your library the result is kept on the station, so it's only done once.

*Where in the code: [`analyze.ts`](../apps/web/src/festival/analysis/analyze.ts).*

### Step 23. Choose a world

Each song gets a **treatment**: its colours, its sky, what runs on the screens, how the cameras behave, and one to three
big ideas such as "portal", "earthquake" or "giant". It's either written by hand or worked out from the recording. A
loud song picks from a harder list than a soft one.

The same song always gets the same world, unless you change it on the control desk (next step).

*Where in the code: [`treatment.ts`](../apps/web/src/show/treatment.ts).*

### Step 24. Write the show

Now Festi has the beats and the world, and turns them into a **cue list**, like the one a real show crew reads from:

```
0:42.1  lights go low
0:44.0  camera: close on the performer
0:51.6  fire          ← exactly on the drop
```

The big moments never move. Only camera work and small surprises change from night to night. On the **control desk** you
can see every cue, switch it off, or take over by hand.

*Where in the code: [`compile.ts`](../apps/web/src/show/compile.ts) writes it,
[`runner.ts`](../apps/web/src/show/runner.ts) plays it.*

### Step 25. Who walks on

Thirteen artists have a figure of their own. When a song of theirs plays, that figure takes the stage and brings its own
colours, moves and weather. Two of them on one song: both walk on, and the two vibes are mixed.

They're toys in a style, not portraits, with lettering and ink of our own.

*Where in the code: [`figures.ts`](../apps/web/src/show/figures.ts).*

### Step 26. Where the models come from

The people, the stage and every move are made in **Blender**, a free 3D program. Then they're packed into small files the
web app can load.

Moves are made **per beat**, not per second: 12 steps to a beat, with the kick on the first. The app plays them at the
song's own speed. That's why everybody lands on the beat in a slow song and in a fast one.

*Where in the code: [`art/festival/README.md`](../art/festival/README.md).*

### Step 27. Draw it, again and again

A moving picture is many still ones, quickly. For each one the festival does the same four things:

1. Ask the player: where in the song are we?
2. Look up which beat, which part and which cues that is.
3. Move everybody, the lights and the camera to match.
4. Draw it.

It always works from the song's own clock, so if you jump to another moment, the show is right there with you.

*Where in the code: [`festival.ts`](../apps/web/src/festival/festival.ts) is the conductor. The files beside it are the
crowd, the dancers, the screens, the sky.*

### Step 28. An example: the watching eyes

On a song by Travis Scott, before a drop:

| When | What you see |
|---|---|
| The build-up starts | The black hole opens and becomes one gold eye that glances around, once a beat |
| Halfway | It splits into two: a red eye and a violet eye |
| Then | They land on whoever is staring: the giant, the mountain on ASTROWORLD, or the performer. He stops moving. |
| The last beats | The camera comes closer, the pupils grow and swallow you |
| **The drop** | You're in the visualizer. One ring passes on every beat, and the pattern changes at every bar. |

All of it is counted in beats, so it fits any song.

*Where in the code: [`gaze.ts`](../apps/web/src/festival/gaze.ts) is the eye and
[`pulse.ts`](../apps/web/src/festival/pulse.ts) the visualizer's beat. Both are short, and good first files to read.*

### Step 29. Keeping it smooth

A 160 Hz screen shows a new picture every 6 milliseconds, so everything in step 27 has to fit in that. Festi does it like
this:

- **It draws as fast as your screen shows**, up to 165 a second on a computer. A phone gets 60, to stay cool.
- **It gets things ready early**, before you see them. Otherwise the first fire of the night would cause a hiccup.
- **It draws in a clever order**, so the graphics card does less work for the same picture.
- **If your computer can't keep up**, the picture gets a little softer, and sharper again when there's room.

*Where in the code: [`warm.ts`](../apps/web/src/festival/warm.ts), [`order.ts`](../apps/web/src/festival/order.ts),
[`sharpness.ts`](../apps/web/src/festival/sharpness.ts).*

### Step 30. Keeping it safe

Fast flashing can hurt people with photosensitive epilepsy. **Photosafe** is on by default: it watches the finished
picture and holds back anything that would flash more than three times a second.

The 18+ scenes are a switch, and it's off until you turn it on.

*Where in the code: [`flashguard.ts`](../apps/web/src/festival/flashguard.ts).*

> **You now know:** Festi studies the song, picks a world, writes a cue list, and draws it live on the song's own clock.

---

## G. Getting it to people

### Step 31. Where the code is kept

The project is a folder on your PC and a copy on **GitHub**, a website that stores code.

- A **commit** is a saved step with a message, like a save point in a game.
- A **push** sends your commits to GitHub.

### Step 32. One push updates everything

After a push, computers at GitHub do the rest:

```
 you push
    │
    ▼
 1. TEST       every automatic check runs
 2. NUMBER     3.6.0 becomes 3.6.1 by itself
 3. BUILD      Windows, Mac, Linux and Android at the same time
    ▼
 4. PUBLISH    one release with every file in it
    │
    ├──► PC apps find it, download it, show "Restart to update"
    ├──► phones and browsers show "Update now" once your PC has updated
    ├──► the download links now give the new version
    └──► the Docker image for servers is built
```

*Where in the code: the whole recipe is [`release.yml`](../.github/workflows/release.yml).*

### Step 33. The rules it follows

- **Nothing is published if a test or a build fails.** People keep the version they have.
- **The Mac is the exception.** GitHub sometimes has no Mac free, so nobody waits for it. Its file is added later.
- **Only pushes that change an app are released.** Changing just a guide like this one isn't.
- **`[no release]` in the commit message** pushes without releasing.
- **A bigger number** for a big update: `npm run release -- minor` goes from 3.6 to 3.7, and `-- major` to 4.0.

The website has its own small job. It goes online again when the website or the festival changes.

### Step 34. What each person sees

| Where | How it finds out | What they do |
|---|---|---|
| **Windows and Linux app** | Looks when it opens, when you come back to it, and every 30 minutes. Downloads it quietly. | Press **Restart to update**, or just quit and it installs |
| **Web app** | Compares its own number with the station's | Press **Update now**. The queue and the place in the song are kept. |
| **Android app** | It shows the web app, so it gets the same bar | Press **Update now** |
| **Mac app** | It isn't signed by Apple, so it can't replace itself | Download it again from the website |
| **A server with Docker** | It doesn't look by itself | `docker compose pull`, then `docker compose up -d` |

**Phones follow your computer.** The web app comes from your station, so a phone shows its button after the PC has updated.

### Step 35. The Android key

Android only replaces an app when the old and the new one are signed with the same **key**. Ours is in `data/keys/`.
GitHub has a hidden copy for its builds and never shows it again.

**Keep a copy of that folder somewhere safe.** If it's lost, everybody with the Android app has to remove it and install a
new one.

> **You now know:** you push once, GitHub tests, numbers, builds and publishes, and every app offers the update.

---

## H. Changing it yourself

Say you want to **write a note on a song**. It's a good example because it touches every layer.

### Step 36. Decide where it goes

Ask two questions:

1. **Does somebody see or press it?** Then there's a change in `apps/web/src/`.
2. **Does it have to be remembered?** Then there's a change in `backend/chillstation/` too.

A note needs both: a text box, and a place to keep the text.

### Step 37. Follow the layers

| Layer | The change for a note | Where |
|---|---|---|
| Remember | A "note" column on songs, and a small file that adds it to existing libraries | `models.py`, `migrations/versions/` |
| Ask and answer | A new question: "save this note for song 42" | `api/library.py` |
| Tell the web app about it | `npm run gen:api` writes the new question into the web app | by itself |
| Show | The text box | `apps/web/src/components/` |

A new colour or a different button text only needs the last row.

### Step 38. Try it

With Festi open, this starts a copy of the web app that reloads each time you save a file:

```powershell
npm run dev
```

Then open the address it prints, normally <http://localhost:5173/app/>. It uses the station that's already running, so you see **your real library**, and
changes you make there are real. If you changed the station too, quit Festi (right-click its icon by the
clock) and start the station from the code first, in a second window. That one keeps its own library, in the project's `data` folder:

```powershell
cd backend
```

```powershell
python -m chillstation serve --data-dir ../data
```

### Step 39. Check it

**Tests** are small programs that check the big one. This runs the ones for the web app and the website:

```powershell
npm test
```

If you changed the station, run its tests from the `backend` folder:

```powershell
python -m pytest
```

GitHub runs all of them again after the push. Running them first only means you find out sooner.

### Step 40. Send it out

Save it, with a message that says what it does. People read these in the release notes.

```powershell
git add -A
```

```powershell
git commit -m "Write a note on a song"
```

Then push. **This is the moment it goes out to everybody.**

```powershell
git push
```

Watch it at <https://github.com/mjbeefrags-web/FestiFy/actions>. Green means it's out.

> **That's the whole project.** You know what the pieces are, how a song gets from a search box to a festival, and how a
> change gets from your PC to everybody.

---

## Your links

| What | Link |
|---|---|
| **Your web app, on this PC** | <http://127.0.0.1:8765/app/> (Festi has to be open) |
| **Your web app, on your phone at home** | Festi on the PC, then Settings, **Connect a phone**, and scan the code |
| **Your web app, away from home** | Needs a free private tunnel once: [REMOTE-ACCESS.md](../REMOTE-ACCESS.md) |
| **The page to send friends** | <https://mjbeefrags-web.github.io/FestiFy/> |
| **Windows** | <https://github.com/mjbeefrags-web/FestiFy/releases/latest/download/Festi-Setup.exe> |
| **Android** | <https://github.com/mjbeefrags-web/FestiFy/releases/latest/download/Festi.apk> |
| **Mac** (Apple silicon) | <https://github.com/mjbeefrags-web/FestiFy/releases/latest/download/Festi.dmg> |
| **Linux** | <https://github.com/mjbeefrags-web/FestiFy/releases/latest/download/Festi.AppImage> |
| **Every version, with notes** | <https://github.com/mjbeefrags-web/FestiFy/releases> |

## When something goes wrong

| What you see | What it means | What to do |
|---|---|---|
| A red cross on GitHub after a push | A test or a build failed, and nothing was published | Open it, read the last lines of the red step, fix it, push again |
| Red, but only on the macOS step | GitHub had no Mac free. Everything else **is** released, and the Mac link still gives the last Mac version. | Press **Re-run failed jobs** later, and the Mac file is added |
| Red, and the message is about a download or a server | GitHub had a bad moment | Press **Re-run failed jobs** |
| Green, but the PC app doesn't say anything | It looks every 30 minutes | Right-click the Festi icon by the clock, **Check for updates** |
| The phone doesn't show the button | The PC hasn't updated yet | Update the PC first |
| The web app link doesn't open | Festi isn't running on the PC | Open Festi |
| A song plays only 30 seconds | The full recording wasn't found | Try another version of it, or paste a YouTube link in search |
| Your Android app is older than 3.5.1 and won't update | It was signed with a different key (step 35) | Remove it once, install the new one, connect it again. Your music is on the computer. |
| A bad version went out | It happens | `git revert HEAD`, then `git push`. That releases the old code again under a new, higher number. |

## Where everything lives

**In the project**

| Folder | What's in it | Steps |
|---|---|---|
| `backend/chillstation/api/` | The questions the station answers | 8 |
| `backend/chillstation/services/` | The work behind them: search, downloads, streaming, suggestions | 14 to 21 |
| `apps/web/src/pages/` | One file per page: Home, Search, Library, Settings and the rest | 5 |
| `apps/web/src/components/` | The parts pages are made of: the player bar, the song list, the update bar | 5 |
| `apps/web/src/player/` | The queue and the sound | 11 to 13 |
| `apps/web/src/show/` | Turns a song into a show | 23 to 25 |
| `apps/web/src/festival/` | Studies the song and draws the festival | 22, 27 to 30 |
| `art/festival/` | The Blender files | 26 |
| `.github/workflows/` | The recipes GitHub follows: `ci.yml` tests, `release.yml` releases, `pages.yml` does the website | 32 |

The old name, ChillStation, is still used for some folders and settings on purpose. Changing those would make existing
installs lose their library.

**Never put in the public code:** your music, your library, passwords, and anything in `data/` and `media/`.

## Words you'll meet

| Word | Meaning |
|---|---|
| **Station** | The part of Festi that holds your music and answers every screen |
| **API** | The list of questions a screen can ask the station |
| **Database** | One file with tables of facts: songs, likes, listens |
| **Cache** | A shelf for temporary things, emptied when it's full |
| **Queue** | The songs that play next |
| **Drop** | The moment a song explodes after a build-up |
| **Cue** | One instruction in a show: at this moment, do this |
| **Commit, push** | A saved step, and sending your saved steps to GitHub |
| **Branch** | A line of work. Releases come from the one called `chillstation-rebuild`. |
| **Release** | A numbered version people can download |
| **Workflow** | A recipe GitHub follows by itself |
| **Version 3.6.1** | 3 is the generation, 6 the big updates in it, 1 the small ones since |

Going deeper: [SYSTEM_DESIGN.md](SYSTEM_DESIGN.md) for how the parts are built, [SHOW_ARCHITECTURE.md](SHOW_ARCHITECTURE.md)
for how a show works, and [PRODUCTION_BIBLE.md](PRODUCTION_BIBLE.md) for how the shows are designed.
