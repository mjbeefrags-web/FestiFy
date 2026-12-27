"""What the server does to stay light on a phone: small covers and compressed text."""
import struct
import zlib
from pathlib import Path

import pytest

from chillstation.models import Album


def png(path: Path, size: int) -> Path:
    """A noisy square picture, so it doesn't compress to nothing."""
    import random
    rng = random.Random(1)
    rows = b"".join(b"\0" + rng.randbytes(size * 3) for _ in range(size))

    def chunk(kind: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))

    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0))
                     + chunk(b"IDAT", zlib.compress(rows)) + chunk(b"IEND", b""))
    return path


@pytest.fixture
def cover(ctx, settings, library):
    original = png(settings.media_root / "covers" / "a.png", 700)
    with ctx.Session() as s:
        album = s.query(Album).filter_by(title="Rodeo").one()
        album.cover_path = "covers/a.png"
        s.commit()
        return f"/api/v1/albums/{album.id}/cover", original


def test_cover_without_a_size_is_the_original(client, cover):
    url, original = cover
    assert client.get(url).content == original.read_bytes()


def test_small_cover_is_smaller_and_made_once(client, cover, settings, monkeypatch):
    if not settings.ffmpeg:
        pytest.skip("needs ffmpeg")
    url, original = cover
    small = client.get(url, params={"w": 96})
    assert small.status_code == 200 and small.headers["content-type"] == "image/jpeg"
    assert len(small.content) < original.stat().st_size / 10
    assert "immutable" in small.headers["cache-control"]
    monkeypatch.setattr("chillstation.services.covers.subprocess.run", lambda *a, **k: pytest.fail("made it twice"))
    assert client.get(url, params={"w": 96}).content == small.content


def test_cover_falls_back_to_the_original(client, cover, monkeypatch):
    url, original = cover
    monkeypatch.setattr("chillstation.config.Settings.ffmpeg", property(lambda self: "no-such-program"))
    assert client.get(url, params={"w": 320}).content == original.read_bytes()


def test_only_the_sizes_we_make(client, cover):
    assert client.get(cover[0], params={"w": 97}).status_code == 422


def test_library_data_is_compressed(client, library):
    response = client.get("/api/v1/library", headers={"Accept-Encoding": "gzip"})
    assert response.headers["content-encoding"] == "gzip" and response.json()


def test_app_code_is_compressed(settings, tmp_path):
    from fastapi.testclient import TestClient

    from chillstation.app import create_app

    web = tmp_path / "web"
    (web / "assets").mkdir(parents=True)
    (web / "index.html").write_text("<!doctype html>" + "<p>hello</p>" * 200)
    (web / "assets" / "index-abc.js").write_text("console.log('festi');" * 500)
    (web / "assets" / "people-abc.pack").write_bytes(b"FEST" * 2000)
    settings.web_dist = web
    with TestClient(create_app(settings), base_url="http://127.0.0.1:8765", client=("127.0.0.1", 5)) as c:
        gz = {"Accept-Encoding": "gzip"}
        assert c.get("/app/", headers=gz).headers["content-encoding"] == "gzip"
        assert c.get("/app/assets/index-abc.js", headers=gz).headers["content-encoding"] == "gzip"
        assert "content-encoding" not in c.get("/app/assets/people-abc.pack", headers=gz).headers
        assert "content-encoding" not in c.get("/app/", headers={"Accept-Encoding": "identity"}).headers


def test_songs_are_never_compressed_and_still_seek(client, library, ctx):
    from chillstation.models import Track
    with ctx.Session() as s:
        track = s.query(Track).filter_by(title="SICKO MODE").one().id
    whole = client.get(f"/api/v1/tracks/{track}/stream", headers={"Accept-Encoding": "gzip"})
    assert "content-encoding" not in whole.headers and int(whole.headers["content-length"]) == len(whole.content)
    part = client.get(f"/api/v1/tracks/{track}/stream", headers={"Accept-Encoding": "gzip", "Range": "bytes=0-99"})
    assert part.status_code == 206 and len(part.content) == 100 and "content-encoding" not in part.headers
