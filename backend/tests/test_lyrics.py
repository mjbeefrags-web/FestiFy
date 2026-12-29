"""The lyrics service is asked for a song's exact length first; a recording a few seconds out still finds its words."""
from __future__ import annotations

from chillstation.services import lyrics


class Reply:
    def __init__(self, status, data):
        self.status_code, self.ok, self._data = status, status < 400, data

    def json(self):
        return self._data


def version(duration, synced, plain="p"):
    return {"duration": duration, "syncedLyrics": synced, "plainLyrics": plain}


def service(monkeypatch, exact, found):
    """A lyrics service that answers `exact` when asked for one recording and `found` when searched."""
    def get(url, params=None, **_):
        return exact if url.endswith("/get") else Reply(200, found)

    monkeypatch.setattr(lyrics.requests, "get", get)


def test_a_recording_a_little_longer_finds_the_nearest_synced_words(monkeypatch):
    service(monkeypatch, Reply(404, {}), [
        version(200.0, "[00:01.00] other"), version(421.0, None), version(418.0, "[00:01.00] mine"),
    ])
    assert lyrics._fetch("A song", "Somebody", "", 421)["synced"] == "[00:01.00] mine"


def test_words_found_without_times_are_looked_for_again_with_them(monkeypatch):
    service(monkeypatch, Reply(200, version(100, None)), [version(101, "[00:01.00] s")])
    assert lyrics._fetch("Another", "Somebody", "", 100)["synced"] == "[00:01.00] s"


def test_words_of_a_much_shorter_version_are_not_passed_off_as_timed(monkeypatch):
    service(monkeypatch, Reply(404, {}), [version(150, "[00:01.00] s")])
    got = lyrics._fetch("A third", "Somebody", "", 300)
    assert got["synced"] == ""
    assert got["plain"] == "p"
