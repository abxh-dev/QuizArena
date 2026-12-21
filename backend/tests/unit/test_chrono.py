from datetime import datetime, timedelta, timezone

from app.services.chrono import (
    NETWORK_MARGIN_SEC,
    compute_deadline,
    is_submission_expired,
)


def test_chrono_within_time() -> None:
    started = datetime(2026, 1, 1, 10, 0, 0, tzinfo=timezone.utc)
    now = started + timedelta(seconds=60)
    assert is_submission_expired(started, duree_max_sec=60, now=now) is False


def test_chrono_within_network_margin() -> None:
    started = datetime(2026, 1, 1, 10, 0, 0, tzinfo=timezone.utc)
    deadline = compute_deadline(started, duree_max_sec=60)
    assert deadline == started + timedelta(seconds=60 + NETWORK_MARGIN_SEC)

    exactly_on_margin = started + timedelta(seconds=60 + NETWORK_MARGIN_SEC)
    assert (
        is_submission_expired(started, duree_max_sec=60, now=exactly_on_margin) is False
    )


def test_chrono_after_deadline_is_expired() -> None:
    started = datetime(2026, 1, 1, 10, 0, 0, tzinfo=timezone.utc)
    too_late = started + timedelta(seconds=60 + NETWORK_MARGIN_SEC + 1)
    assert is_submission_expired(started, duree_max_sec=60, now=too_late) is True
