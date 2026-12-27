"""Play a song in full without putting it in the library.

The song is found the same way as a download, but it goes into a cache with a size limit. It can be listened to while
it is still arriving, and the next songs in the queue are fetched ahead, so they start at once.
"""
from __future__ import annotations

import hashlib
import json
import logging
import threading
import time
from collections import deque
from collections.abc import Callable
from pathlib import Path

from ..config import Settings
from ..models import DownloadJob
from . import downloader

log = logging.getLogger(__name__)


class Entry:
    """One song in the cache: finished, or still arriving."""

    def __init__(self, stem: Path) -> None:
        self.stem = stem
        self.path: Path | None = None  # set as soon as there is something to hear
        self.size: int | None = None   # how big it will be, when the source says
        self.done = False
        self.error = ""
        self.readers = 0

    @property
    def ready(self) -> bool:
        """Enough is known to start sending it."""
        return self.done or bool(self.error) or (self.path is not None and self.size is not None)


class Feed:
    """How a source tells the cache what is arriving."""

    def __init__(self, entry: Entry, stopped: Callable[[], bool]) -> None:
        self._entry, self.stopped = entry, stopped

    @property
    def started(self) -> bool:
        return self._entry.path is not None

    def arriving(self, path: Path, size: int | None) -> None:
        if self._entry.path is None:
            self._entry.size, self._entry.path = size, path


def fetch_song(settings: Settings, job: DownloadJob, stem: Path, feed: Feed) -> Path:
    """The real source: the same search and the same audio as a download, written straight to its final name."""
    video = downloader.find_on_youtube(settings, job)
    written: list[Path] = []

    def hook(status: dict) -> None:
        if feed.stopped():
            raise downloader.Cancelled
        if status.get("status") not in ("downloading", "finished") or not status.get("filename"):
            return
        written[:] = [Path(status["filename"])]
        if status.get("downloaded_bytes"):
            exact = (status.get("info_dict") or {}).get("filesize") or status.get("total_bytes")
            feed.arriving(written[0], int(exact) if exact else None)

    opts = {
        "format": "bestaudio[ext=m4a][protocol^=http]/bestaudio[ext=webm][protocol^=http]/bestaudio/best",
        "outtmpl": str(stem).replace("%", "%%") + ".%(ext)s",
        "nopart": True, "continuedl": False, "overwrites": True,
        "noprogress": True,
        "fixup": "never",  # it is being listened to: nobody may rewrite it
        "progress_hooks": [hook],
    }
    for attempt in range(2):
        try:
            with downloader._ydl(settings, opts) as ydl:
                ydl.extract_info(video["url"], download=True)
            break
        except downloader.Cancelled:
            raise
        except Exception as exc:
            if feed.stopped():
                raise downloader.Cancelled from exc
            if attempt or feed.started:
                raise downloader.DownloadError(f"YouTube stopped sending this song: {str(exc)[:200]}") from exc
            opts["format"] = "bestaudio/best"
            time.sleep(1)
    if not written or not written[0].is_file():
        raise downloader.DownloadError("Nothing arrived for this song.")
    return written[0]


class StreamCache:
    def __init__(self, settings: Settings, limit: int | None = None) -> None:
        self.settings = settings
        self.limit = limit if limit is not None else settings.stream_cache_mb * 1024 * 1024
        self.fetch: Callable[[Settings, DownloadJob, Path, Feed], Path] = fetch_song  # swapped in tests
        self._entries: dict[str, Entry] = {}
        self._next: deque[dict] = deque()
        self._lock = threading.RLock()
        self._closing = threading.Event()
        self._walking = False
        self._urgent = 0  # songs somebody is waiting to hear right now
        self._folder: Path | None = None

    @property
    def folder(self) -> Path:
        with self._lock:
            if self._folder is None:
                folder = self.settings.data_dir / "stream-cache"
                folder.mkdir(parents=True, exist_ok=True)
                kept = {p.stem for p in folder.glob("*.json")}
                for path in folder.iterdir():  # whatever a previous run didn't finish
                    if path.stem not in kept:
                        path.unlink(missing_ok=True)
                self._folder = folder
            return self._folder

    # ------------------------------------------------------------ asking for songs

    def open(self, song: dict) -> Entry:
        """The song, from the cache or on its way. Whoever asks is waiting to hear it."""
        entry, fresh = self._entry(song)
        if fresh:
            with self._lock:
                self._urgent += 1
            threading.Thread(target=self._now, args=(song, entry), name="festi-stream", daemon=True).start()
        return entry

    def ahead(self, songs: list[dict]) -> None:
        """The songs coming up, soonest first. Replaces the ones that were waiting."""
        with self._lock:
            self._next = deque(songs)
            if self._walking or not songs or self._closing.is_set():
                return
            self._walking = True
        threading.Thread(target=self._walk, name="festi-ahead", daemon=True).start()

    def close(self) -> None:
        self._closing.set()

    # ------------------------------------------------------------ what is kept

    def usage(self) -> tuple[int, int]:
        """How many finished songs, and how many bytes."""
        sizes = [audio.stat().st_size for _, audio in self._kept()]
        return len(sizes), sum(sizes)

    def clear(self) -> None:
        for note, audio in self._kept():
            self._drop(note, audio)

    # ------------------------------------------------------------ inside

    def _entry(self, song: dict) -> tuple[Entry, bool]:
        about = f"{song.get('artist') or ''}|{song.get('title') or ''}|{round(float(song.get('duration') or 0))}"
        name = hashlib.sha256(about.lower().encode()).hexdigest()[:32]
        with self._lock:
            entry = self._entries.get(name)
            if entry and not entry.error and (not entry.done or (entry.path and entry.path.is_file())):
                if entry.done:
                    self._touch(entry)
                return entry, False
            entry = self._entries[name] = Entry(self.folder / name)
            audio = self._audio(entry.stem.with_suffix(".json"))
            if audio:
                entry.path, entry.size, entry.done = audio, audio.stat().st_size, True
                self._touch(entry)
            return entry, not entry.done

    def _now(self, song: dict, entry: Entry) -> None:
        try:
            self._run(song, entry)
        finally:
            with self._lock:
                self._urgent -= 1

    def _walk(self) -> None:
        while True:
            while self._urgent and not self._closing.is_set():  # the song being listened to goes first
                time.sleep(0.1)
            with self._lock:
                if not self._next or self._closing.is_set():
                    self._walking = False
                    return
                song = self._next.popleft()
                entry, fresh = self._entry(song)
            if fresh:
                self._run(song, entry)

    def _run(self, song: dict, entry: Entry) -> None:
        job = downloader.job_from_song(song)
        try:
            path = self.fetch(self.settings, job, entry.stem, Feed(entry, self._closing.is_set))
            entry.stem.with_suffix(".json").write_text(
                json.dumps({"file": path.name, "title": job.title, "artist": job.artist}), encoding="utf-8")
            entry.path, entry.size, entry.done = path, path.stat().st_size, True
            self._trim()
        except downloader.Cancelled:
            entry.error = "Festi is closing."
        except downloader.DownloadError as exc:
            entry.error = str(exc)
        except Exception as exc:  # whatever yt-dlp throws, somebody is waiting for an answer
            log.exception("Streaming %s failed", job.title)
            entry.error = f"Couldn't play this song: {str(exc)[:200]}"

    def _audio(self, note: Path) -> Path | None:
        try:
            audio = note.with_name(Path(json.loads(note.read_text(encoding="utf-8"))["file"]).name)
        except (OSError, ValueError, KeyError, TypeError):
            return None
        return audio if audio.is_file() else None

    def _kept(self) -> list[tuple[Path, Path]]:
        """Finished songs, the longest unheard first."""
        found = []
        for note in self.folder.glob("*.json"):
            audio = self._audio(note)
            if audio:
                found.append((note.stat().st_mtime, note, audio))
        return [(note, audio) for _, note, audio in sorted(found)]

    @staticmethod
    def _touch(entry: Entry) -> None:
        try:
            entry.stem.with_suffix(".json").touch()
        except OSError:
            pass

    def _drop(self, note: Path, audio: Path) -> bool:
        with self._lock:
            entry = self._entries.get(note.stem)
            if entry and entry.readers:
                return False
            try:
                audio.unlink(missing_ok=True)
                note.unlink(missing_ok=True)
            except OSError:  # Windows: still open somewhere
                return False
            self._entries.pop(note.stem, None)
            return True

    def _trim(self) -> None:
        kept = self._kept()
        total = sum(audio.stat().st_size for _, audio in kept)
        for note, audio in kept[:-1]:  # never the one that just arrived
            if total <= self.limit:
                return
            size = audio.stat().st_size
            if self._drop(note, audio):
                total -= size
