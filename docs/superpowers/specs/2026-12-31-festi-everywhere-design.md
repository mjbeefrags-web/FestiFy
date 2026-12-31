# Festi everywhere: one account, instant play, every screen

Status: written 2026-12-31, waiting for the owner's approval. Nothing here is built.

This covers the whole programme and designs two parts fully: **instant play** and **the Festi account**. The new
look, TV and cars each get their own short design before they are built; what they must respect is written here.

## 1. What is wanted, and why

In the owner's words: an account "holding your data albums and so on", "playing any song streamed without waiting
for it to load", and a UI that is "dark, alive, modern and artistic, euphoric", on every screen: phone, web,
desktop, vertical monitors, TV and car. The current look reads as "lame cheap ai".

Decided by the owner:

- With the computer off, a phone can play **everything they own**, not only songs saved on it.
- The songs live in a **Festi cloud** that Festi runs, not in each person's Google Drive.

The reading behind it, not contradicted so far: Festi should feel like a real product people live in, not a program
on one PC.

**Goals**

1. Sign in once per device and find the same albums, songs, likes, playlists, history and settings.
2. Your own songs play anywhere, with the home computer off.
3. A song that Festi had a chance to prepare starts within half a second. Any other starts in about five, not ten.
4. Nothing that works today stops working, signed in or not.
5. No monthly cost at the owner's size, and no way to be billed by surprise.

**Not goals for now:** open sign-up for the public, sharing songs between people, full songs streamed from YouTube
by the cloud, several people sharing one station, payments.

**It has failed if:** a song, like or playlist is ever lost by syncing; the festival or Dreams look or run worse;
Festi needs an account to work; one person can reach another's files; or a bill arrives nobody agreed to.

## 2. What exists today (audit)

| Part | Today | Meaning for this work |
|---|---|---|
| Station (`backend/`) | FastAPI, SQLAlchemy, Alembic, SQLite or Postgres. Holds the library, downloads, streams | Stays. It becomes one of the account's devices |
| Accounts | None. Likes, play counts and resume points sit on the song rows; playlists belong to the station | Needs shared identities and change tracking, added beside what is there |
| Devices | Phones pair with one station by QR code or password and hold a hashed token | Pairing stays for people without an account. The same pattern is reused for accounts |
| Live updates | Server-sent events inside one station | Stays. The cloud needs its own signal between devices |
| Web app (`apps/web`) | React 19, Vite. The public build already answers its own requests from a library in the browser (`visitor/`) | The signed-in web app is the same idea with an account behind it, so few screens have to know |
| Public site | GitHub Pages, no server | Stays as the guest version |
| Desktop (`apps/desktop`) | Electron around a local station, updates itself | Gains sign-in. No change in how it runs |
| Android (`apps/android`) | A web page in a native shell; sound comes from the page | Fine for phones. Not enough for Android Auto |
| iPhone, TV, cars | Nothing native | See section 8 |
| Festival and Dreams | Three.js, in the web app | Untouched by all of this |

**Where the wait comes from**, measured on four songs on 2026-12-31: 9.0 to 10.3 seconds from play to first sound.

- Finding the match on YouTube: 1.0 to 1.6 s
- Getting its audio address: 2.6 to 2.9 s
- A wait YouTube sets before the good-quality audio may be fetched: about 5 to 7 s, counted from the lookup
- A song looked up beforehand, with that wait already past: **0.43 s**

On eight songs, every one also had a low-quality version (about 49 kbps) with no wait. Starting from that one, with
nothing remembered or prepared, first sound came after 4.0 to 5.2 s. Five songs looked up together took 5.2 s, about
the same as one.

## 3. Ways to build it

| | Good | Bad |
|---|---|---|
| **Festi cloud on Cloudflare (picked)** | One sign-in, one system. 10 GB free, no charge for listening | A checkout step even on the free plan. Everybody's music shares the 10 GB |
| Each person's Google Drive | Others' music never uses the owner's storage | Everyone must connect Google; more parts to break; probably slower to start |
| Neon for everything | One database product | 5 GB of transfer a month is about 1,400 plays, then the project stops until next month |

The owner picked the first on 2026-12-31. File storage sits behind one small interface, so Drive can be added later
if Festi opens to everybody.

## 4. Shape of the whole thing

```
             Festi cloud (Cloudflare, one address)
        sign-in · library data · song files · "something changed"
          /            |               |               \
   desktop app     web app         Android app        TV, later car
   (station)     (any browser)   (opens the cloud)    (code sign-in)
       |
   downloads, imports, streaming, festival, all as today
```

- **The cloud** is a new folder, `apps/cloud`: one TypeScript Worker. D1 (SQL) keeps accounts, devices and library
  data. R2 keeps song files and covers. One Durable Object per account puts that account's changes in order and
  tells its connected devices to look. The Worker also serves the web app, at the same address.
- **The station** keeps doing everything it does. Signed in, it syncs in the background. Signed out, or with the
  cloud unreachable, it behaves exactly as now.
- **The signed-in web app** keeps a copy of the library data in the browser, answers its own screens from it, and
  plays songs from the cloud.
- **The GitHub Pages app** stays as the guest version. "Sign in" there opens the cloud address. Songs a guest added
  stay where they are; they aren't moved across.

## 5. The account

### Signing in

- Email and password. The email is only a name to sign in with: nothing is sent to it and no mail service is used.
- **By invitation.** The owner's account comes from a one-time setup code printed when the cloud is first
  installed. After that the owner makes invite links, single use, valid for 7 days.
- The password never leaves the device. The device stretches it (PBKDF2-SHA-256, 600,000 rounds, a salt per
  account) and sends the result; the cloud stores only a keyed hash of that. This also fits the free plan's limit of
  10 ms of work per request.
- Asking for the salt of an unknown email returns a steady made-up one, so the answer doesn't reveal who has an
  account.
- **Forgotten password:** any signed-in device can set a new one. Otherwise, a recovery code shown once at sign-up,
  which the app asks the person to keep. With neither, the account can't be recovered, and sign-up says so.
- Ten wrong tries on one account or from one address in 15 minutes means a wait.

### Devices

- Every device has its own random 256-bit token; the cloud keeps only its hash. In a browser it is an HttpOnly,
  Secure, SameSite=Strict cookie. On a station it is kept in the system's credential store (Python `keyring`), or
  in a file only that user can read where there is none, as in Docker.
- Settings lists devices with name, kind and last seen, each with **Sign out**, plus **Sign out everywhere else**.
  Signing a device out closes its connection at once and its next request is refused. Songs already saved on it are
  removed the next time it opens with a connection. Nobody can do that while it stays offline, and the screen says so.
- **TV and other screens without a keyboard** show a QR code and an 8-character code, valid for 10 minutes, single
  use. A signed-in phone opens it, sees the device's name and presses Allow.

### What an account holds

| Kind | Synced | Stays on the device |
|---|---|---|
| Albums, songs, covers | Yes, with the files | Paths and folders on that computer |
| Likes, playlists and their order | Yes | |
| Plays | Yes, every play as its own entry | |
| Where you stopped, podcasts and audiobooks included | Yes | |
| Saved items: albums and songs wanted but not owned yet | Yes | The download queue itself |
| Preferences: look, 18+ switch, lyrics on or off | Yes | Volume, picture quality, reduced motion |

### Playing with the computer off

- Songs are served from the cloud with seeking, only to the account they belong to. There are no public links.
- Web and phone can also save songs for offline, as today.
- **Songs you don't own** still need a running station for the full version. With the computer off they play as
  30-second previews. Pressing Save puts the song on the account's saved items; the next time a signed-in station
  with downloads on is running it fetches the song and puts it online. (Builder's proposal, small, because the
  download queue already exists.)

### Putting songs online

- After sign-in the station asks once: "Keep my songs online, so they play with this computer off". It shows how
  many songs and how much space, and says plainly: only put online what you have the right to store. Nothing is sent
  before a yes. It can be paused or turned off, and the online copies removed, at any time.
- One file at a time, slower while a song is playing, continuing after a restart. The file is sent as it is, never
  converted. Files above 50 MB go in parts, because a request may carry at most 100 MB.
- Files are named by the account and a SHA-256 of their contents. The cloud checks that hash on arrival, so a
  damaged upload is refused, and the same file isn't stored twice for one account. Files are never shared or compared
  between accounts.
- The other way too: a second signed-in computer lists everything, plays from the cloud, and can fetch the files with
  **Keep on this computer**.

### Never a surprise bill

- The cloud refuses to store more than **9 GB in total**, below the free 10 GB, counting the bin and unfinished
  uploads. Space is reserved before an upload starts, so two devices can't pass the limit together.
- Each invited person gets 1 GB unless the owner changes it. Settings shows used and left.
- When full, uploads stop with a clear message. Everything else keeps working.
- If the free plan's daily request limit is reached, devices carry on from their own copy and the songs saved on
  them, and sync after midnight UTC.
- The ceiling is a setting in the cloud's configuration. Raising it is the owner's decision, never automatic.

## 6. Keeping devices in step

**Identity.** Every album, song, playlist, playlist entry and play gets a random id (`uid`) that is the same on every
device. The station's own numeric ids stay as they are inside the station. Existing rows get theirs in an Alembic
migration.

**Changes.**

1. A change is saved locally first, together with a line in an outbox, in one transaction. The screen never waits
   for the cloud.
2. The outbox is sent in batches of up to 100. The account's Durable Object merges them one batch at a time and
   gives each changed record the next number in the account's sequence.
3. Other devices hold a WebSocket open. They are told only "there is something after 4182" and fetch the rest. A
   device that was away asks with the last number it saw. If the socket is down it asks when opened, and every five
   minutes while in use.

Sending the same batch twice changes nothing.

**When two devices disagree.**

| What | Rule |
|---|---|
| Fields such as a title, like or setting | Merged field by field; the newest change to that field wins. Order uses hybrid logical clocks, and a device whose clock runs ahead is held to the cloud's time |
| Plays | Every play has its own id and is only ever added. Play counts are counted from them, on top of the count each song had before accounts |
| Playlists | Each entry is its own record with a position between its neighbours, so two people adding or moving at once both keep their work |
| Edited here, deleted there | The delete wins, but goes to the bin, where it can be restored for 30 days |
| The same playlist name made on two devices | Both are kept |

**First sign-in with songs already there.** Nothing is replaced. Songs match by file contents first, then by artist,
title and length within two seconds. Matches become one song with the likes, plays and playlists of both. Everything
else is added.

**Deleting.** Removing a song removes it everywhere and moves the online file to a 30-day bin. A station that hears of
a delete from another device moves a file Festi made into its own 30-day bin, never straight to nothing. Files in the
person's own music folders are never touched; the station remembers they were removed so a folder scan doesn't bring
them back.

**Backups.** D1 can go back 7 days on the free plan. The station also copies its database before the first sync, and
the originals stay on the computer.

### Cloud data

| Table | Holds |
|---|---|
| `accounts` | id, email, salt, password hash, recovery hash, role, storage limit, storage used, sequence |
| `devices` | id, account, name, kind, token hash, created, last seen, revoked |
| `invites`, `link_codes` | hash of the code, who made it, expiry, used by |
| `records` | account, kind (album, song, playlist, entry, saved, progress, preference), uid, fields, clock per field, deleted at, sequence |
| `plays` | account, uid, song uid, when, seconds, device, sequence |
| `files` | account, SHA-256, size, type, state (reserved, stored, binned), date binned |

Every query takes the account from the token, never from the request. Tests try to reach another account's data
through every route.

### Cloud routes (`/cloud/v1`)

`setup`, `join`, `salt`, `sign-in`, `sign-out`, `password`, `recover` · `devices` · `link` (start, look, allow,
claim) · `invites` · `changes` (send, fetch since) · `live` (WebSocket) · `files/{sha256}` (reserve, send, read with
ranges) · `bin` (list, restore, empty) · `usage` · `export` (all library data as one JSON file) · `account` (delete
everything, after typing the password).

### Safety

HTTPS only. Requests that change something are checked for origin as well as the cookie. The page keeps its strict
content policy. Secrets live only in Cloudflare's secret store, never in the repository. Logs hold no emails, tokens,
titles or file names. The files are private but not end-to-end encrypted: whoever runs the cloud, and Cloudflare,
could technically read them. The sign-up page says so.

**Rights.** Cloudflare's terms ask for the necessary rights to what is stored, and they can remove content or suspend
an account. Songs downloaded from YouTube may not meet that. The owner has been told. Festi never shares files
between accounts, uploads nothing without a yes, and keeps the originals at home, so a suspension would cost the
online copies and not the music. This is a description of the risk, not legal advice.

## 7. Instant play

All of this is in the station. It needs no account and comes first.

1. **Remember matches.** Which video belongs to which song is kept in the database for good, saving 1 to 1.6 s
   every time after the first. A remembered match that stops working is searched again.
2. **Keep addresses warm.** An audio address stays in memory with the moment it may be used and when it expires. It
   is dropped 10 minutes before expiry.
3. **Prepare while browsing.** In this order: the song being pointed at or touched, the next three in the queue, the
   top search result, then the first eight songs visible on the page. Only the lookup is done, no audio is fetched,
   so YouTube's wait passes while the person is still reading.
4. **Prepared songs start in under half a second** at full quality.
5. **Not prepared?** If the song offers an audio version with no wait, it starts with the best such one (about 49 kbps) and
   changes to the full-quality one at the same moment in the song, with a short crossfade between the player's two existing
   audio elements, as soon as that is allowed: a few seconds in. About 4 to 5 seconds instead of 10, and about 3 to 4
   with a remembered match. If there is no such version, it waits as today.
   YouTube's wait is always respected, never bypassed.
6. **Something happens at once.** The press answers immediately: the cover and title move in and the player shows the
   song arriving. If it takes longer than expected the player says so.

**Good manners.** At most three lookups at a time and 60 in ten minutes, not counting songs somebody pressed. If
YouTube refuses or slows down, preparing stops for 15 minutes and only pressed songs are looked up. A switch in
Settings turns preparing off, for metered connections.

**Your own songs** already start at once at home. From the cloud, the first part of the next song is fetched ahead.

**Done when**, on the same four songs plus sixteen others, on the owner's connection: prepared songs start in 0.5 s
or less in at least 18 of 20, unprepared ones in 6 s or less in at least 18 of 20, and the change of quality can't be
heard as a gap or repeat.

## 8. Every screen

| Screen | How | Possible now? |
|---|---|---|
| Desktop | The app that exists, plus sign-in | Yes |
| Web, any computer | The cloud address | Yes |
| Vertical monitor, kiosk | Same web app with its own tall layout, part of the new look | Yes |
| Android phone | The app that exists, opening the cloud address when signed in | Yes |
| iPhone, iPad | The web app added to the home screen. Playing with the screen locked must be tested on a real iPhone | Yes, with that test |
| Android TV | The same APK with a TV start screen, a 10-foot layout, remote-only navigation and code sign-in. Installed from Festi's site | Yes. Needs a TV or the emulator |
| Android Auto | A native player (Media3 `MediaLibraryService`) that signs in as its own device and plays from the cloud. Google's own templates, no custom screens | Yes, for personal use with Android Auto's developer setting for apps from outside the store |
| iPhone app, CarPlay | Native Swift, with Apple's CarPlay audio entitlement | Waits: $99 a year and Apple's approval |
| Apple TV | Native SwiftUI, because tvOS has no web view | Waits: same $99 a year |

**Stores.** The version of Festi that plays from YouTube should be expected to be refused by Apple and Google. A
store version would hold only the account, your own songs, previews and the festival. The cloud web app is already
exactly that, so a store version stays possible without a second product.

**Future devices** need three things: a code sign-in, the `changes` route and the `files` route.

**The new look** gets its own design, with mockups to react to, straight after instant play. It must respect: dark
and alive, not flat navy panels in outlined boxes; the owner's reference pictures (near-black, one big wash of light,
large round portraits, quiet text, a floating bar) as a direction and not a copy; at most three flashes a second and
the reduced-motion setting; no artists' likenesses on the public site; the festival and Dreams unchanged; one set of
colours, type and spacing for all screens, with separate layouts for phone, tall, desktop and TV.

## 9. Order and size

| Phase | What | Size | Done when |
|---|---|---|---|
| 1 | Instant play | Small to medium | The numbers in section 7 |
| 2 | The new look, vertical screens included (own design first) | Large | The owner approves it on desktop, phone and a tall screen |
| 3a | Cloud: sign-in, devices, invites, on a local copy | Medium | All cloud tests pass with no Cloudflare account needed |
| 3b | Sync: station and web app | Large; the riskiest part | The tests in section 10 |
| 3c | Songs online, limits, bin | Medium | The whole library plays on a phone with the computer off |
| 4 | Android TV (own design first) | Medium | Everything reachable with a remote, on a TV or emulator |
| 5 | Android Auto (own design first) | Medium | Works in Google's desktop head unit, then in a car |
| 6 | iPhone app, CarPlay, Apple TV | Large | Only if the owner joins Apple's programme |

Each phase is released only when it works and the owner says so. Phases 1 and 2 don't need the cloud. If phase 3
stops halfway, Festi still works as it does today.

**What the owner has to do:** make a Cloudflare account, complete the R2 checkout, and approve the first install.
This is needed before 3a goes live, not before it is built. Festi's builder never enters payment details.

## 10. How it is tested

- Merge rules: tests first, including random orders of the same changes, which must always end in the same library.
- Two stations and a browser against a local cloud: work offline on each, reconnect, compare all three.
- Cut the connection in the middle of a batch and an upload; restart; nothing is lost or doubled.
- First sign-in on a **copy** of the real library, never the real one, comparing counts of songs, likes, plays and
  playlists before and after.
- Every cloud route tried without a token, with a signed-out one and with another account's.
- The storage limit reached by two devices at once.
- An older app version against a newer cloud: the cloud ignores what it doesn't know, keeps fields it doesn't
  recognise, and tells a device that is too old to update instead of guessing.
- All existing tests, and the festival's picture and speed unchanged.

## 11. Risks

| Risk | What is done about it |
|---|---|
| YouTube changes and streams break or slow down | Falls back to today's path; limits on lookups; owned songs don't depend on it |
| Sync loses something | Bin instead of deletes, database copy before the first sync, originals at home, tests on a copy |
| Cloudflare removes files or suspends the account | Originals at home; library data can be exported; storage behind one interface |
| The free plan changes | The limit is a setting; plain SQL and plain files can move elsewhere |
| A lost password and recovery code | Said clearly at sign-up; any signed-in device can reset it |
| The new look and sync both touch the web app | They come one after the other, not together |
| No iPhone, TV or car to test on | Named in each phase; never reported as working without it |

**Depends on:** Cloudflare Workers, D1, R2 and Durable Objects; yt-dlp; for later phases, Google's and Apple's
programmes.

## 12. Left to the builder

File layout inside `apps/cloud`, the exact form of position keys and clocks, batch timing, wording that follows
Festi's plain style, and the crossfade length. Anything that changes what sections 5 to 7 promise comes back to the
owner.

## Sources

Checked 2026-12-31: [R2 pricing](https://developers.cloudflare.com/r2/pricing/),
[starting with R2](https://developers.cloudflare.com/r2/get-started/),
[Workers limits](https://developers.cloudflare.com/workers/platform/limits/),
[D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/),
[D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/),
[Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/),
[Cloudflare terms](https://www.cloudflare.com/terms/),
[Neon plans](https://neon.com/docs/introduction/plans.md),
[Drive storage](https://support.google.com/drive/answer/9312312),
[CarPlay entitlements](https://developer.apple.com/documentation/carplay/requesting-carplay-entitlements.md),
[Apple's programme](https://developer.apple.com/programs/whats-included/),
[media apps for cars](https://developer.android.com/training/cars/media),
[testing car apps](https://developer.android.com/training/cars/testing),
[TV app quality](https://developer.android.com/docs/quality-guidelines/tv-app-quality).

Not confirmed on an official page: that tvOS still has no web view (older articles and forum posts say so), and how
the stores would judge an app that plays from YouTube.
