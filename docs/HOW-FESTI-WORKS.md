# How Festi works, in simple steps

Read it from the top. Each part goes one step deeper, so you can stop whenever you have enough.

1. [Festi in one minute](#1-festi-in-one-minute)
2. [The five pieces](#2-the-five-pieces)
3. [What happens when you press play](#3-what-happens-when-you-press-play)
4. [What happens when you add a song](#4-what-happens-when-you-add-a-song)
5. [How the festival knows the beat](#5-how-the-festival-knows-the-beat)
6. [One push updates everything](#6-one-push-updates-everything)
7. [Adding a feature, start to finish](#7-adding-a-feature-start-to-finish)
8. [What each person sees when there's an update](#8-what-each-person-sees-when-theres-an-update)
9. [Your links](#9-your-links)
10. [When something goes wrong](#10-when-something-goes-wrong)
11. [Where everything lives](#11-where-everything-lives)
12. [Words you'll meet](#12-words-youll-meet)

---

## 1. Festi in one minute

Your music lives on **your computer**. Festi on that computer is a small private radio station: it keeps the songs and
hands them out. Everything else, such as the window on your PC, your phone or a browser tab, is a **screen** that
connects to it.

```
                    your computer
              ┌───────────────────────┐
              │  the station          │
              │  songs, covers, likes │
              └──────────┬────────────┘
          ┌──────────────┼──────────────┐
     PC window         phone         browser
```

So:

- Like a song on your phone, and it's liked on your PC, because there is only one library.
- If the computer is off, the other screens have nothing to connect to. Songs you saved offline on a phone still play.
- There's no Festi company server with your music on it.

## 2. The five pieces

| Piece | In plain words | Folder |
|---|---|---|
| **The station** | The kitchen. Keeps the songs, finds new ones, answers every request. | `backend/` |
| **The web app** | Everything you see and press, the player, and the festival. | `apps/web/` |
| **The desktop app** | A box with the station and the web app inside, so one install gives you both. | `apps/desktop/` |
| **The Android app** | A thin window that opens the web app from your station. | `apps/android/` |
| **The website** | The public page where people read about Festi and download it. | `apps/site/` |

The one to remember: **there is only one set of screens.** The PC app, the phone and the browser all show the same web
app. Change it once and it changes in all of them.

## 3. What happens when you press play

1. You press a song. The web app asks the station for that song's file.
2. The station checks that you're allowed (this PC, or a phone you paired) and starts sending it.
3. The web app plays it through the sound controls: same loudness for every song, equaliser, crossfade.
4. It tells the station the song was played. That's what feeds "Because you listened to" and the recap.
5. If the festival is open, it reads where the song is, many times a second, and moves everything to match.

### A song you don't have

1. You find it in search, on an artist's page or in Discover, and press play. The station starts looking when you point at it.
2. The station finds a free copy of the recording and sends it to you **while it is still arriving**, so you don't wait for all of it.
3. It fetches the next three songs in your queue in the background, so they start at once.
4. These songs go in a separate cache on the station (1 GB, about 250 songs), not in your library. When it's full, the ones you
   haven't heard for longest go first. You can see and clear it in Settings.
5. Want to keep one? Press download. That's the next part.

## 4. What happens when you add a song

1. You search. The station looks in the public Apple Music, Deezer and Spotify catalogs for names and covers.
2. You press download. The station finds a free copy of the recording.
3. It turns it into a normal music file, writes in the title, artist and cover, and puts it in your library.
4. It tells every open screen, so the song shows up everywhere without a refresh.

## 5. How the festival knows the beat

1. **Listen once.** The first time a song is needed, your computer studies it and writes down the tempo, every beat, the
   quiet parts, the build-ups and the drops.
2. **Write a script.** From that, Festi writes a show: which camera, which lights, when the fire goes, when the black
   hole opens. The same song gets the same kind of show, made for its own beats.
3. **Play it.** Sixty times a second at best, the festival asks "which beat is it now?" and draws that moment.

The watching eye is a good example. On a song by Travis Scott, before a drop:

| When | What you see |
|---|---|
| The build-up starts | The black hole opens and becomes one gold eye that looks round, a glance per beat |
| Halfway | It splits into two: a red eye and a violet eye |
| Then | They land on whoever is staring: the giant, the mountain on ASTROWORLD, or the performer. He stops moving. |
| The last beats | The camera comes closer, the pupils grow and swallow you |
| **The drop** | You're in the visualizer. One ring passes on every beat, and the pattern changes at every new bar. On ASTROWORLD it's a fairground ride. |

The code for that is small and has tests: `gaze.ts` says what the eye does at each beat, and `pulse.ts` ties the
visualizer to the beat. Both are in `apps/web/src/festival/`.

## 6. One push updates everything

"Push" means sending your saved changes to GitHub, the site that stores the code. From there, computers at GitHub do the
rest by themselves:

```
 you push
    │
    ▼
 1. TEST       every automatic check runs
    ▼
 2. NUMBER     3.5.0 becomes 3.5.1 by itself
    ▼
 3. BUILD      Windows, Mac, Linux and Android at the same time
    ▼
 4. PUBLISH    one release with every file in it
    │
    ├──► PC apps find it, download it, show "Restart to update"
    ├──► phones and browsers show "Update now" once your PC has updated
    ├──► the download links now give the new version
    └──► the Docker image for servers is built
```

The rules it follows:

- **Nothing is published if a test or a build fails.** People keep the version they have. (Testing and building run at
  the same time to save time, but publishing waits for both.)
- **The Mac is the exception.** GitHub sometimes has no Mac free, so nobody waits for it. Its file is added to the release
  when it's done.
- **Only pushes that change an app are released.** Changing just a guide like this one doesn't make a new version.
- **You can push without releasing.** Put `[no release]` in the commit message.
- **You can pick a bigger number** for a big update: `npm run release -- minor` gives 3.6.0, and `-- major` gives 4.0.0.
- **Two pushes close together are fine.** They wait in line. If you push several times while one is building, the newest
  one goes next, and it has everything in it.

The website has its own small job: it's put online again when the website or the festival changes.

The whole recipe is one file: [`.github/workflows/release.yml`](../.github/workflows/release.yml).

## 7. Adding a feature, start to finish

Say you want a sleep timer.

1. **Change the code.** A new button is in `apps/web/src/`. If it has to remember or look up something, that part is in
   `backend/chillstation/`.
2. **Look at it on your computer.** This opens the web app and reloads each time you save:

   ```powershell
   npm run dev
   ```

3. **Run the checks.** The same ones GitHub runs, so you find out early:

   ```powershell
   npm test
   ```

4. **Save it with a short message.** People will read it in the "New since" list of the release, so write what it does.

   ```powershell
   git add -A
   ```

   ```powershell
   git commit -m "Add a sleep timer"
   ```

5. **Push.** This is the moment it goes out to everybody.

   ```powershell
   git push
   ```

6. **Watch it if you like:** <https://github.com/mjbeefrags-web/FestiFy/actions>. A green tick means it's out. If it's red,
   see [part 10](#10-when-something-goes-wrong).

There is no step 7. The number, the installers, the release and the update buttons happen by themselves.

## 8. What each person sees when there's an update

| Where | How it finds out | What they see | What they do |
|---|---|---|---|
| **Windows and Linux app** | Looks when it opens, when you come back to it, and every 30 minutes. Downloads it quietly. | "Festi 3.5.1 is ready" | Press **Restart to update**, or do nothing and it installs when they quit |
| **Web app** (browser or home screen) | Compares its own number with the station's | "Festi 3.5.1 is here" | Press **Update now**. The queue and the place in the song are kept. |
| **Android app** | It shows the web app, so it gets the same bar | "Festi 3.5.1 is here" | Press **Update now** |
| **Mac app** | It isn't signed by Apple, so it can't replace itself | Nothing they can rely on | Download it again from the website |
| **Somebody new** | The download links always point at the newest release | The newest version | Install it |
| **A server with Docker** | It doesn't look by itself | Nothing | `docker compose pull`, then `docker compose up -d` |

Two things to know:

- **Phones follow your computer.** The web app comes from your station, so the phone shows its button after your PC app
  has updated.
- **The Android app itself rarely needs an update**, because it is only the window. When it does, download it again from
  the website and it installs over the old one. That works from 3.5.1 on, because Android only replaces an app when both
  were signed with the same key, and 3.5.1 is the first with the permanent one. If you have an older one, remove it once,
  install the new one and connect it again. Your music is on the computer, so it isn't lost.

The button is always part of the version people **already have**. The web app's "Update now" arrived in 3.5.0, so it
shows from the first version after that.

## 9. Your links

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

`127.0.0.1` means "this same computer". It opens **your** library on your PC, and it won't work for anybody you send it
to. Friends get the website link, and their Festi holds their own music.

## 10. When something goes wrong

| What you see | What it means | What to do |
|---|---|---|
| A red cross on GitHub after a push | A test or a build failed, and nothing was published | Open it, read the last lines of the red step, fix it, push again |
| Red, but only on the macOS step | GitHub had no Mac free. Everything else **is** released, and the Mac link still gives the last Mac version. | Press **Re-run failed jobs** later, and the Mac file is added |
| Red, and the message is about a download or a server | GitHub had a bad moment | Press **Re-run failed jobs** |
| Green, but the PC app doesn't say anything | It looks every 30 minutes | Right-click the Festi icon by the clock, **Check for updates** |
| The phone doesn't show the button | The PC hasn't updated yet | Update the PC first |
| The web app link doesn't open | Festi isn't running on the PC | Open Festi |
| A bad version went out | It happens | `git revert HEAD`, then `git push`. That releases the old code again under a new, higher number. |

Updating never touches your music. The library is in a different folder from the app.

## 11. Where everything lives

**In the project**

| Folder | What's in it |
|---|---|
| `backend/chillstation/api/` | The questions the station answers: library, playlists, downloads, covers |
| `backend/chillstation/services/` | The work behind them: downloading, scanning folders, recommendations |
| `apps/web/src/pages/` | One file per page: Discover, Library, Settings and the rest |
| `apps/web/src/components/` | The parts pages are made of: the player bar, the song list, the update bar |
| `apps/web/src/player/` | The sound |
| `apps/web/src/show/` | Turns a song into a script for its show |
| `apps/web/src/festival/` | Draws the festival: stage, crowd, figures, cameras, visualizer |
| `art/festival/` | The Blender files the 3D models come from |
| `scripts/version.mjs` | Picks the next version number |
| `.github/workflows/` | The recipes GitHub follows: `ci.yml` tests, `release.yml` releases, `pages.yml` does the website |

**On your PC**

| What | Where |
|---|---|
| Your library, likes and playlists | `%APPDATA%\ChillStation\chillstation.db` |
| The project | The folder you downloaded the code into |

The old name, ChillStation, is still used for folders and settings on purpose. Changing those would make existing
installs lose their library.

**Never sent to GitHub's public code:** your music, your library, passwords, and anything in `data/` and `media/`.

**Keep a copy of `data/keys/`.** That's the permanent key for the Android app. GitHub has it in a private store for its
builds and never shows it again, so if that folder is lost, the key can't be read back.

## 12. Words you'll meet

| Word | Meaning |
|---|---|
| **Commit** | A saved step, with a message saying what changed |
| **Push** | Sending your commits to GitHub |
| **Branch** | A line of work. Releases come from the one called `chillstation-rebuild`. |
| **Release** | A numbered version people can download |
| **Workflow** | A recipe GitHub follows by itself |
| **API** | The list of questions the web app can ask the station |
| **Station** | The part of Festi that holds your music and answers every screen |
| **Version 3.5.1** | 3 is the generation, 5 the big updates in it, 1 the small ones since |

Going deeper: [SYSTEM_DESIGN.md](SYSTEM_DESIGN.md) for how the parts are built, and
[PRODUCTION_BIBLE.md](PRODUCTION_BIBLE.md) for how the shows are designed.
