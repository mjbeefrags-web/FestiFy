"""Small copies of album covers, so a 48-pixel picture doesn't cost a 1000-pixel download.

The bundled ffmpeg makes them, once each, into <data>/cache/covers. Anything that goes wrong means the
original is sent instead: a big cover is better than none.
"""
from __future__ import annotations

import hashlib
import logging
import os
import subprocess
import threading
from pathlib import Path

from ..config import Settings

log = logging.getLogger("chillstation")

WIDTHS = (96, 320, 640)
_making = threading.Semaphore(2)  # a full page of new covers must not start twenty ffmpegs


def sized(settings: Settings, original: Path, width: int) -> Path:
    """The cover at most `width` pixels wide, or the original if a copy can't be made or wouldn't be smaller."""
    if width not in WIDTHS or not settings.ffmpeg:
        return original
    stat = original.stat()
    key = hashlib.sha1(f"{original}|{stat.st_mtime_ns}|{stat.st_size}".encode()).hexdigest()
    copy = settings.data_dir / "cache" / "covers" / f"{key}-{width}.jpg"
    if not copy.is_file():
        with _making:
            if not copy.is_file() and not _shrink(settings.ffmpeg, original, copy, width):
                return original
    return copy if copy.stat().st_size < stat.st_size else original


def _shrink(ffmpeg: str, original: Path, copy: Path, width: int) -> bool:
    part = copy.with_name(f"{copy.stem}.{os.getpid()}.part.jpg")
    try:
        copy.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(
            [ffmpeg, "-nostdin", "-v", "error", "-y", "-i", str(original), "-frames:v", "1",
             "-vf", f"scale='min({width},iw)':-2:flags=lanczos", "-q:v", "4", str(part)],
            check=True, capture_output=True, timeout=20,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )
        part.replace(copy)
        return True
    except (OSError, subprocess.SubprocessError) as error:
        log.info("No small copy of %s: %s", original.name, error)
        part.unlink(missing_ok=True)
        return False
