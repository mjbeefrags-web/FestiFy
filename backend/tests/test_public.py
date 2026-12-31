"""A public web app: anybody may look round, nobody may touch anything."""
import re

import pytest
from fastapi.testclient import TestClient

from chillstation.api import system
from chillstation.app import create_app
from chillstation.config import Settings
from chillstation.services import catalog, lyrics

from .conftest import remote_client

#: Written out here on purpose: opening another route to strangers should mean coming back to this list.
GUEST_MAY = {("GET", "/api/v1/system"), ("GET", "/api/v1/catalog/search"), ("GET", "/api/v1/catalog/albums/{key}"),
             ("GET", "/api/v1/catalog/artist"), ("GET", "/api/v1/lyrics")}


@pytest.fixture
def public_app(tmp_path):
    system._attempts.clear()
    return create_app(Settings(data_dir=tmp_path / "data", public=True, password="open sesame",
                               feedback=False, public_url="https://festi.example", workers=1))


@pytest.fixture
def visitor(public_app):
    with TestClient(public_app, base_url="https://festi.example", client=("100.64.0.2", 5000)) as c:
        yield c


def test_public_means_no_downloads_no_starter_and_nobody_trusted_by_address():
    s = Settings(public=True, downloads=True, starter=True, trust_local=True)
    assert (s.downloads, s.starter, s.trust_local) == (False, False, False)
    assert Settings().public is False


def test_a_visitor_is_let_in_and_told_nothing_about_the_server(visitor):
    info = visitor.get("/api/v1/system").json()
    assert info["access"] == "guest"
    assert info["media_dir"] is None and info["lan_urls"] == []


def test_a_visitor_may_do_only_what_is_on_the_list(app, visitor):
    """Every route there is, including ones added later: closed unless somebody opened it on purpose."""
    open_anyway = {"/api/v1/health", "/api/v1/auth/login", "/api/v1/suggestions",
                   "/api/v1/suggestions/{suggestion_id}/vote"}
    paths = app.openapi()["paths"]
    tried = 0
    for path, methods in paths.items():
        if path in open_anyway:
            continue
        for method in methods:
            if (method.upper(), path) in GUEST_MAY:
                continue
            url = re.sub(r"{\w+}", "1", path.replace("{kind}", "podcast"))
            response = visitor.request(method.upper(), url, json={})
            assert response.status_code == 403, f"{method} {path} answered {response.status_code}"
            tried += 1
    assert tried > 40
    assert all(method.lower() in paths[path] for method, path in GUEST_MAY)


def test_the_owner_still_gets_in_with_the_password(visitor):
    assert visitor.get("/api/v1/home").status_code == 403
    assert visitor.post("/api/v1/auth/login", json={"password": "open sesame"}).status_code == 200
    assert visitor.get("/api/v1/home").status_code == 200
    assert visitor.get("/api/v1/library/folders").status_code == 403


def test_other_websites_cannot_use_it_as_their_backend(visitor):
    response = visitor.get("/api/v1/system", headers={"sec-fetch-site": "cross-site"})
    assert response.status_code == 403


def test_one_visitor_cannot_use_up_the_catalogues(visitor, monkeypatch):
    monkeypatch.setattr(catalog, "search", lambda q: {"songs": [], "albums": []})
    codes = [visitor.get("/api/v1/catalog/search?q=a", headers={"x-real-ip": "9.9.9.9"}).status_code
             for _ in range(70)]
    assert codes[0] == 200 and codes[-1] == 429
    other = visitor.get("/api/v1/catalog/search?q=a", headers={"x-real-ip": "8.8.4.4"})
    assert other.status_code == 200


def test_a_private_station_ignores_a_made_up_address(app):
    with remote_client(app) as c:
        for n in range(10):
            c.post("/api/v1/auth/login", json={"password": "no"}, headers={"x-real-ip": f"1.1.1.{n}"})
        last = c.post("/api/v1/auth/login", json={"password": "no"}, headers={"x-real-ip": "2.2.2.2"})
    assert last.status_code == 429


def test_forgotten_callers_do_not_pile_up():
    system._attempts.clear()
    for n in range(system.REMEMBERED + 50):
        system.throttle(f"x:{n}", 5, -1)
    assert len(system._attempts) <= system.REMEMBERED + 1


def test_pages_carry_the_public_headers_and_no_api_explorer(visitor):
    response = visitor.get("/api/v1/health")
    assert "max-age" in response.headers["strict-transport-security"]
    assert "frame-ancestors 'none'" in response.headers["content-security-policy"]
    assert visitor.get("/api/docs").status_code == 404
    assert visitor.get("/api/openapi.json").status_code == 404


def test_a_private_station_has_neither(client):
    response = client.get("/api/v1/health")
    assert "strict-transport-security" not in response.headers
    assert client.get("/api/docs").status_code == 200


def test_words_for_a_song_only_the_visitor_has(visitor, monkeypatch):
    asked = []
    monkeypatch.setattr(lyrics, "_fetch", lambda *a: asked.append(a) or
                        {"synced": "[00:01.00] la", "plain": "la", "instrumental": False})
    response = visitor.get("/api/v1/lyrics?title=Song&artist=Me&album=Mine&duration=61.4")
    assert response.json()["synced"] == "[00:01.00] la"
    assert asked == [("Song", "Me", "Mine", 61)]
    assert visitor.get("/api/v1/lyrics?title=&artist=Me").status_code == 422
