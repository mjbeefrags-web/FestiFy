# Deploying ChillStation for free

Three pieces: a **PostgreSQL** database, the **backend + web app** (one container),
and the **website** (static). All have free tiers.

> **Before you go public:** downloading copyrighted audio on a server you host for
> others is legally different from a person doing it at home. Set
> `CHILL_DOWNLOADS=false` so the public instance is **browse + 30-second preview**
> only, unless you have the rights. Keep full downloading for the desktop app and
> your own private instance.

---

## 1. Database — Neon (free Postgres)

1. Create a project at [neon.tech](https://neon.tech).
2. Copy the connection string (`postgresql://user:pass@ep-xxx.neon.tech/neondb?sslmode=require`).
3. You'll give it to the backend as `DATABASE_URL`. ChillStation normalises
   `postgres://`/`postgresql://` to the `psycopg` driver and runs its Alembic
   migrations on boot — nothing to set up by hand.

Supabase's free Postgres works the same way.

---

## 2. Backend + web app — Render (or Railway / Fly.io)

The `Dockerfile` already builds the web app and serves it with the API from one
image, so any container host works.

**Render (free web service):**
1. New → Web Service → connect this GitHub repo.
2. Runtime: Docker (it finds the root `Dockerfile`).
3. Environment variables:
   | Key | Value |
   |-----|-------|
   | `DATABASE_URL` | your Neon string |
   | `CHILL_TRUST_LOCAL` | `false` (already the Docker default) |
   | `CHILL_PUBLIC_URL` | `https://your-app.onrender.com` |
   | `CHILL_DOWNLOADS` | `false` for a public instance |
   | `CHILL_STARTER` | `false` (don't auto-download on a shared host) |
   | `CHILL_PASSWORD` | a shared password, **or** leave unset and use the pairing link in the logs |
   | `CHILL_MULTIUSER` | `true` *(only once accounts land — see the handoff backlog §E/§F)* |
4. Add a persistent disk mounted at `/data` if you want uploads/library files to
   survive deploys (Render free has ephemeral disk; the DB is on Neon regardless).

Railway and Fly.io: same image, same variables. On Fly, `fly launch` from the repo
root and set the secrets with `fly secrets set`.

First visit: with `CHILL_TRUST_LOCAL=false` and no password, the server prints a
one-hour pairing link in its logs — open it once to unlock the browser.

### A public web app, open to anybody

**You already have one.** The website (section 3) carries the whole app at `https://<owner>.github.io/<repo>/app/`, with no
server behind it: the visitor's browser asks Apple's catalog and LRCLIB itself (`apps/web/src/visitor/alone.ts`), and
their songs stay in that browser. It costs nothing and never sleeps. What follows is the same app with a server of yours
behind it, which adds Deezer results and Spotify links.

`deploy/web-app.Dockerfile` builds a smaller image for an address you hand out to strangers. It sets `CHILL_PUBLIC=true`:

- Anybody can search, hear 30-second clips, walk into the festival and open Dreams, without pairing.
- Visitors add songs from their own device. Those stay in their browser and are never uploaded.
- Every other part of the server answers "needs your own Festi". Downloading is off and can't be turned on.
- Each visitor gets 60 catalog questions a minute.
- The artists' figures are left out of the build, as on the website.

**Railway (free plan):** new project, add a service from this repo, then in its settings:

| Setting | Value |
|---------|-------|
| Dockerfile path | `deploy/web-app.Dockerfile` |
| Health check | `/api/v1/health` |
| Serverless (sleep when idle) | on |
| `PORT` | `8765` |
| `CHILL_PUBLIC_URL` | the address Railway gives you |

It needs no database or disk: nothing on the server is worth keeping. The first visit after a quiet spell takes a few
seconds while it wakes.

Only run `CHILL_PUBLIC` behind a proxy that sets `X-Real-IP` itself, as Railway does. That header is how visitors are told apart.

---

## 3. Website — GitHub Pages

`.github/workflows/pages.yml` is ready. In the repo settings:
1. Settings → Pages → Source: GitHub Actions.
2. Settings → Secrets and variables → Actions → **Variables**:
   | Variable | Value |
   |----------|-------|
   | `FEEDBACK_API` | `https://your-app.onrender.com/api/v1/suggestions` (optional, powers the live idea board) |
3. Push to `main` (or run the workflow). The site builds with `SITE_BASE=/<repo>/`
   and deploys, with the web app inside it at `app/`.

---

## 4. Release the desktop apps

Push to `chillstation-rebuild` and `.github/workflows/release.yml` tests, numbers, builds and publishes it.
[HOW-FESTI-WORKS.md](HOW-FESTI-WORKS.md) explains it step by step.

It bundles ffmpeg + the PyInstaller server, builds the Windows, macOS (Apple
silicon) and Linux (x64) apps, and creates **one** GitHub release with every
asset the website and the auto-updater read. It also pushes a multi-arch Docker
image to `ghcr.io/<owner>/chillstation`. The builds are unsigned.

---

## Environment variables reference

| Variable | Default | Meaning |
|----------|---------|---------|
| `DATABASE_URL` / `CHILL_DATABASE_URL` | — | Postgres URL; SQLite in the data dir if unset |
| `CHILL_DATA_DIR` | `./data` (`/data` in Docker) | library DB + media |
| `CHILL_HOST` / `CHILL_PORT` | `127.0.0.1` / `8765` | bind address |
| `CHILL_TRUST_LOCAL` | `true` | trust loopback without pairing (set `false` when hosted) |
| `CHILL_FORWARDED_IPS` | `127.0.0.1` | the reverse proxy's IP, for real client IPs |
| `CHILL_PUBLIC_URL` | — | external URL behind a proxy (needed for phone offline + pairing links) |
| `CHILL_PASSWORD` | — | optional shared sign-in password |
| `CHILL_DOWNLOADS` | `true` | set `false` for a public browse + preview instance |
| `CHILL_STARTER` | `true` | download three starter albums on first run |
| `CHILL_PUBLIC` | `false` | a public web app for strangers: visitors get search, clips and their own songs, nothing else |
| `CHILL_FEEDBACK` | `true` | enable the suggestion board |
| `CHILL_CORS_ORIGINS` | GH Pages + localhost | allowed web origins |
