"""The lyrics service is asked for a song's exact length first; a recording a few seconds out still finds its words."""
from __future__ import annotations

from chillstation.services import lyrics


class Reply:
    def __init__(self, status, data): self.status_code, self.ok, self._data = status, status < 400, data
    def json(self): return self._data


def test_a_recording_a_little_longer_finds_the_nearest_synced_words(monkeypatch):
    hits = [{"duration": 200.0, "syncedLyrics": "[00:01.00] other", "plainLyrics": "other"}, {"duration": 421.0, "syncedLyrics": None, "plainLyrics": "untimed"},
            {"duration": 418.0, "syncedLyrics": "[00:01.00] mine", "plainLyrics": "mine"}]
    asked = []
    def get(url, params=None, **_): asked.append((url, params)); return Reply(404, {}) if url.endswith("/get") else Reply(200, hits)
    monkeypatch.setattr(lyrics.requests, "get", get)
    assert lyrics._fetch("A song", "Somebody", "", 421)["synced"] == "[00:01.00] mine"


def test_words_found_without_times_are_looked_for_again_with_them(monkeypatch):
    def get(url, params=None, **_): return Reply(200, {"duration": 100, "syncedLyrics": None, "plainLyrics": "p"}) if url.endswith("/get") else Reply(200, [{"duration": 101, "syncedLyrics": "[00:01.00] s", "plainLyrics": "p"}])
    monkeypatch.setattr(lyrics.requests, "get", get)
    assert lyrics._fetch("Another", "Somebody", "", 100)["synced"] == "[00:01.00] s"


def test_words_of_a_much_shorter_version_are_not_passed_off_as_timed(monkeypatch):
    def get(url, params=None, **_): return Reply(404, {}) if url.endswith("/get") else Reply(200, [{"duration": 150, "syncedLyrics": "[00:01.00] s", "plainLyrics": "p"}])
    monkeypatch.setattr(lyrics.requests, "get", get)
    got = lyrics._fetch("A third", "Somebody", "", 300); assert got["synced"] == "" and got["plain"] == "p"
