"""Playing a song in full without downloading it: sent while it arrives, kept for next time, never in the library."""
import threading
import time
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from chillstation.app import create_app
from chillstation.config import Settings
from chillstation.context import Context
from chillstation.services.downloader import DownloadError
from chillstation.services.streams import StreamCache

SONG = {"key": "itunes:9", "title": "Blinding Lights", "artist": "The Weeknd", "duration": 200.0}
AUDIO = bytes(range(256)) * 400  # 102,400 bytes


def wait_for(check, seconds=5.0):
    end = time.monotonic() + seconds
    while time.monotonic() < end:
        if check():
            return True
        time.sleep(0.02)
    return False


class Source:
    """Stands in for YouTube: hands over half the song, then waits for `more` before the rest."""

    def __init__(self, audio=AUDIO, size=True):
        self.audio, self.size, self.more, self.asked = audio, size, threading.Event(), []
        self.more.set()

    def __call__(self, settings, job, stem: Path, feed):
        self.asked.append(job.title)
        path, half = stem.with_name(stem.name + ".m4a"), len(self.audio) // 2
        with path.open("wb") as out:
            out.write(self.audio[:half])
            out.flush()
            feed.arriving(path, len(self.audio) if self.size else None)
            while not self.more.wait(0.02):
                if feed.stopped():
                    raise DownloadError("stopped")
            out.write(self.audio[half:])
        return path


@pytest.fixture
def source(ctx):
    ctx.streams.fetch = Source()
    return ctx.streams.fetch


def test_a_song_plays_in_full_without_joining_the_library(client, source):
    r = client.get("/api/v1/stream", params=SONG)
    assert r.status_code == 200 and r.content == AUDIO
    assert r.headers["content-type"] == "audio/mp4" and r.headers["accept-ranges"] == "bytes"
    assert client.get("/api/v1/library").json()["albums"] == []
    assert client.get("/api/v1/downloads").json()["jobs"] == []


def test_the_start_can_be_heard_before_the_rest_has_arrived(client, source):
    source.more.clear()
    r = client.get("/api/v1/stream", params=SONG, headers={"Range": "bytes=0-999"})
    assert r.status_code == 206 and r.content == AUDIO[:1000]
    assert r.headers["content-range"] == f"bytes 0-999/{len(AUDIO)}"
    source.more.set()


def test_skipping_ahead_waits_for_that_part(client, source):
    source.more.clear()
    threading.Timer(0.3, source.more.set).start()
    r = client.get("/api/v1/stream", params=SONG, headers={"Range": "bytes=-500"})
    assert r.status_code == 206 and r.content == AUDIO[-500:]


def test_a_range_past_the_end_is_refused(client, source):
    source.more.clear()
    r = client.get("/api/v1/stream", params=SONG, headers={"Range": f"bytes={len(AUDIO)}-"})
    assert r.status_code == 416
    source.more.set()


def test_a_song_of_unknown_size_is_sent_once_it_is_all_there(client, source):
    source.size = False
    assert client.get("/api/v1/stream", params=SONG).content == AUDIO


def test_the_second_time_comes_from_the_cache_even_after_a_restart(client, source, settings):
    client.get("/api/v1/stream", params=SONG)
    client.get("/api/v1/stream", params=SONG)
    assert source.asked == ["Blinding Lights"]
    again = StreamCache(settings)
    again.fetch = Source()
    assert again.open(SONG).done and again.fetch.asked == []


def test_a_half_finished_song_is_not_trusted_after_a_restart(settings):
    first = StreamCache(settings)
    first.fetch = Source()
    first.fetch.more.clear()
    entry = first.open(SONG)
    assert wait_for(lambda: entry.path)
    first.close()
    assert wait_for(lambda: entry.error)
    second = StreamCache(settings)
    second.fetch = Source()
    assert wait_for(lambda: second.open(SONG).done) and second.fetch.asked == ["Blinding Lights"]


def test_a_song_you_own_plays_from_your_library(client, source, library):
    r = client.get("/api/v1/stream", params={"title": "sicko mode", "artist": "Travis Scott"})
    assert r.status_code == 200 and r.content[:4] == b"RIFF" and source.asked == []


def test_a_song_nobody_has_says_so_and_can_be_tried_again(client, ctx):
    def nothing(*_):
        raise DownloadError("No match found on YouTube.")
    ctx.streams.fetch = nothing
    r = client.get("/api/v1/stream", params=SONG)
    assert r.status_code == 404 and "No match" in r.json()["detail"]
    ctx.streams.fetch = Source()
    assert client.get("/api/v1/stream", params=SONG).status_code == 200


def test_the_next_songs_are_fetched_ahead_in_order(client, ctx, source, library):
    songs = [{**SONG, "title": t} for t in ("One", "Two")]
    owned = {"key": "itunes:3", "title": "SICKO MODE", "artist": "Travis Scott"}
    assert client.post("/api/v1/stream/ahead", json={"songs": [owned, *songs]}).status_code == 202
    assert wait_for(lambda: all(ctx.streams.open(s).done for s in songs))
    assert source.asked == ["One", "Two"]


def test_a_new_queue_replaces_what_was_waiting(ctx, source):
    source.more.clear()
    ctx.streams.ahead([{**SONG, "title": t} for t in ("One", "Two", "Three")])
    assert wait_for(lambda: source.asked == ["One"])
    ctx.streams.ahead([{**SONG, "title": "Four"}])
    source.more.set()
    assert wait_for(lambda: len(source.asked) == 2)
    time.sleep(0.1)
    assert source.asked == ["One", "Four"]


def test_the_cache_stays_within_its_size_and_drops_the_oldest(settings):
    small = StreamCache(settings, limit=len(AUDIO) * 2 + 10)
    small.fetch = Source()
    for i, name in enumerate(("One", "Two", "Three")):
        assert wait_for(lambda name=name: small.open({**SONG, "title": name}).done)
        time.sleep(0.05 * (i < 2))
    assert wait_for(lambda: small.usage()[0] == 2)
    assert small.open({**SONG, "title": "Three"}).done and small.fetch.asked == ["One", "Two", "Three"]
    small.open({**SONG, "title": "One"})
    assert wait_for(lambda: small.fetch.asked[-1] == "One")


def test_the_cache_can_be_looked_at_and_emptied(client, source):
    client.get("/api/v1/stream", params=SONG)
    seen = client.get("/api/v1/stream/cache").json()
    assert seen["songs"] == 1 and seen["bytes"] == len(AUDIO) and seen["limit"] > 0
    assert client.delete("/api/v1/stream/cache").status_code == 204
    assert client.get("/api/v1/stream/cache").json()["songs"] == 0


def test_strangers_cannot_stream(app, client):
    with TestClient(app, base_url="http://192.168.1.4:8765", client=("192.168.1.50", 50001)) as phone:
        assert phone.get("/api/v1/stream", params=SONG).status_code == 401


def test_a_browse_only_station_does_not_stream(settings):
    browse = create_app(Settings(data_dir=settings.data_dir, starter=False, workers=1, downloads=False))
    with TestClient(browse, base_url="http://127.0.0.1:8765", client=("127.0.0.1", 50000)) as c:
        assert c.get("/api/v1/stream", params=SONG).status_code == 403
        assert c.post("/api/v1/stream/ahead", json={"songs": [SONG]}).status_code == 403


@pytest.mark.parametrize("downloads", [True, False])
def test_the_finder_is_loaded_early_only_where_songs_can_be_fetched(settings, monkeypatch, downloads):
    loaded = []
    monkeypatch.setattr("chillstation.services.downloader.get_ready", lambda: loaded.append(1))
    monkeypatch.setattr("chillstation.context.FINDER_AFTER", 0.01)
    ctx = Context(Settings(data_dir=settings.data_dir, starter=False, workers=1, downloads=downloads))
    ctx.startup()
    assert wait_for(lambda: loaded, 0.5) == downloads
    ctx.shutdown()
