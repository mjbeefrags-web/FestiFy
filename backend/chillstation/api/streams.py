"""Songs that aren't in the library, played in full. Sent while they are still arriving, with seeking."""
from __future__ import annotations

import asyncio
import re
import time
from collections.abc import AsyncIterator

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse, Response, StreamingResponse
from sqlalchemy.orm import Session

from ..context import Context
from ..schemas import AheadIn, StreamCacheOut
from ..services.downloader import existing_track, job_from_song
from ..services.library_ops import resolve
from ..services.streams import Entry
from .deps import access, get_ctx, get_db
from .media import AUDIO_TYPES

PIECE = 64 * 1024
PATIENCE = 60.0  # seconds without anything new before giving up
HEADERS = {"Cache-Control": "no-store", "Accept-Ranges": "bytes"}


def _allowed(ctx: Context = Depends(get_ctx)) -> None:
    if not ctx.settings.downloads:
        raise HTTPException(403, "This station plays previews only; full songs are turned off.")


router = APIRouter(prefix="/stream", dependencies=[Depends(access)], tags=["stream"])


def _file(path) -> FileResponse:
    return FileResponse(path, media_type=AUDIO_TYPES.get(path.suffix.lower(), "audio/mpeg"),
                        headers={"Cache-Control": "private, max-age=3600"})


def _own_copy(ctx: Context, session: Session, song: dict):
    track = existing_track(session, job_from_song(song))
    path = resolve(ctx.settings, track.file_path) if track else None
    session.rollback()  # a song can play for a long time: don't hold a read transaction open
    return path if path and path.is_file() else None


def _span(header: str | None, size: int) -> tuple[int, int] | None:
    """First and last byte asked for, or None for everything."""
    match = re.fullmatch(r"bytes=(\d*)-(\d*)", (header or "").strip())
    if not match or match.groups() == ("", ""):
        return None
    first, last = match.groups()
    start = int(first) if first else max(0, size - int(last))
    end = min(int(last), size - 1) if first and last else size - 1
    if start > end:
        raise HTTPException(416, "That part of the song doesn't exist.", headers={"Content-Range": f"bytes */{size}"})
    return start, end


async def _send(entry: Entry, start: int, end: int) -> AsyncIterator[bytes]:
    """The bytes asked for, waiting for the ones that haven't arrived."""
    entry.readers += 1
    try:
        with open(entry.path, "rb", buffering=0) as audio:
            audio.seek(start)
            at, heard = start, time.monotonic()
            while at <= end:
                last_look = entry.done
                piece = await run_in_threadpool(audio.read, min(PIECE, end - at + 1))
                if piece:
                    at, heard = at + len(piece), time.monotonic()
                    yield piece
                elif entry.error or last_look or time.monotonic() - heard > PATIENCE:
                    raise ConnectionError(entry.error or "The song stopped arriving.")
                else:
                    await asyncio.sleep(0.05)
    finally:
        entry.readers -= 1


@router.get("", response_class=FileResponse, dependencies=[Depends(_allowed)])
async def stream(request: Request, title: str = Query(min_length=1, max_length=200),
                 artist: str = Query(default="", max_length=200), key: str = Query(default="", max_length=120),
                 duration: float | None = Query(default=None, ge=0, le=86400), ctx: Context = Depends(get_ctx),
                 session: Session = Depends(get_db)):
    song = {"key": key, "title": title, "artist": artist, "duration": duration}
    mine = await run_in_threadpool(_own_copy, ctx, session, song)
    if mine:
        return _file(mine)
    entry = await run_in_threadpool(ctx.streams.open, song)
    waited = time.monotonic()
    while not entry.ready:
        if time.monotonic() - waited > PATIENCE:
            raise HTTPException(504, "This song is taking too long to arrive. Try again.")
        await asyncio.sleep(0.05)
    if entry.error:
        raise HTTPException(404, entry.error)
    if entry.done:
        return _file(entry.path)
    span = _span(request.headers.get("range"), entry.size)
    start, end = span or (0, entry.size - 1)
    headers = {**HEADERS, "Content-Length": str(end - start + 1)}
    if span:
        headers["Content-Range"] = f"bytes {start}-{end}/{entry.size}"
    return StreamingResponse(_send(entry, start, end), status_code=206 if span else 200, headers=headers,
                             media_type=AUDIO_TYPES.get(entry.path.suffix.lower(), "audio/mpeg"))


@router.post("/ahead", status_code=202, response_class=Response, dependencies=[Depends(_allowed)])
def ahead(body: AheadIn, ctx: Context = Depends(get_ctx), session: Session = Depends(get_db)):
    """The next songs in somebody's queue: have them ready before they are needed."""
    songs = [s.model_dump() for s in body.songs if s.title.strip()]
    ctx.streams.ahead([s for s in songs if not _own_copy(ctx, session, s)])


@router.get("/cache", response_model=StreamCacheOut)
def cache(ctx: Context = Depends(get_ctx)):
    songs, size = ctx.streams.usage()
    return StreamCacheOut(songs=songs, bytes=size, limit=ctx.streams.limit)


@router.delete("/cache", status_code=204)
def clear_cache(ctx: Context = Depends(get_ctx)):
    ctx.streams.clear()
