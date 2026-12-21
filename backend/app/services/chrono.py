from datetime import datetime, timedelta, timezone

NETWORK_MARGIN_SEC = 10


def _ensure_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def compute_deadline(
    started_at: datetime,
    duree_max_sec: int,
    margin_sec: int = NETWORK_MARGIN_SEC,
) -> datetime:
    """Compute the authoritative server deadline (started_at + duree + margin)."""
    start_utc = _ensure_utc(started_at)
    return start_utc + timedelta(seconds=duree_max_sec + margin_sec)


def is_submission_expired(
    started_at: datetime,
    duree_max_sec: int,
    now: datetime,
    margin_sec: int = NETWORK_MARGIN_SEC,
) -> bool:
    """Return True iff `now` is strictly after the deadline."""
    deadline = compute_deadline(started_at, duree_max_sec, margin_sec=margin_sec)
    return _ensure_utc(now) > deadline
