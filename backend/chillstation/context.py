"""Everything one running server owns: settings, database, events, workers."""
from __future__ import annotations

import logging
import threading

from .config import Settings
from .db import make_engine, make_sessionmaker, migrate
from .events import EventBus
from .jobs import JobManager
from .security import PairingCodes
from .services import downloader, starter
from .services.scanner import FolderWatcher
from .services.streams import StreamCache

log = logging.getLogger(__name__)

FINDER_AFTER = 5.0  # seconds after starting: opening the app comes first


class Context:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.engine = make_engine(settings.db_url)
        self.Session = make_sessionmaker(self.engine)
        self.events = EventBus()
        self.pairing = PairingCodes()
        self.jobs = JobManager(self)
        self.streams = StreamCache(settings)
        self.watcher = FolderWatcher(settings, self.Session,
                                     lambda: self.events.publish("library", {"reason": "folder"}))
        self.finder: threading.Timer | None = None
        self.started = False

    def startup(self, background: bool = True) -> None:
        migrate(self.engine)
        _ = self.settings.media_root  # create folders
        self.jobs.resume()
        self.watcher.restart()
        if self.settings.downloads:
            self.finder = threading.Timer(FINDER_AFTER, lambda: downloader.get_ready())
            self.finder.daemon = True
            self.finder.start()
        if self.settings.starter:
            if background:
                threading.Thread(target=self.seed_starter, name="chill-starter", daemon=True).start()
            else:
                self.seed_starter()
        self.started = True

    def seed_starter(self) -> list[int]:
        try:
            with self.Session() as session:
                if not starter.needs_seed(session):
                    return []
                ids = starter.seed(session)
            self.jobs.submit(ids)
            self.events.publish("library", {"reason": "starter", "queued": len(ids)})
            log.info("Queued %d starter songs", len(ids))
            return ids
        except Exception:
            log.exception("Starter library failed")
            return []

    def shutdown(self) -> None:
        self.watcher.stop()
        if self.finder:
            self.finder.cancel()
        self.jobs.shutdown()
        self.streams.close()
        self.engine.dispose()
