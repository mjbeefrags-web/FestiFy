from __future__ import annotations

from collections.abc import Iterator

from fastapi import Depends, HTTPException, Request
from sqlalchemy.orm import Session

from ..context import Context
from ..security import check_access


def guests(endpoint):
    """Opens a route to visitors of a public web app. Every route without this mark, and any new one, is closed
    to them, so only mark what reads nothing private and changes nothing."""
    endpoint.guests_may = True
    return endpoint


def get_ctx(request: Request) -> Context:
    return request.app.state.ctx


def get_db(request: Request) -> Iterator[Session]:
    with request.app.state.ctx.Session() as session:
        yield session


def access(request: Request, session: Session = Depends(get_db)) -> str:
    """Every private endpoint depends on this: local computer, a paired device, or 401."""
    settings = request.app.state.ctx.settings
    try:
        how = check_access(request, session, settings.auth, settings.trust_local, settings.public)
    finally:
        session.rollback()  # don't hold a read transaction open for long responses (SSE, audio)
    if how == "guest" and not getattr(request.scope.get("endpoint"), "guests_may", False):
        raise HTTPException(403, "That needs your own Festi. It's free to install.")
    return how


def local_only(how: str = Depends(access)) -> str:
    """Things that touch this computer's disk (import folders, export paths)."""
    if how not in ("local", "open"):
        raise HTTPException(403, "That only works on the computer running Festi.")
    return how


def get_or_404(session: Session, model, pk: int, what: str = "That item"):
    obj = session.get(model, pk)
    if obj is None:
        raise HTTPException(404, f"{what} doesn't exist anymore.")
    return obj
