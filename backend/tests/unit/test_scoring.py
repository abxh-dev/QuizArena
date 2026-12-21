from decimal import Decimal

from app.services.scoring import compute_score


def test_compute_score_normal_case() -> None:
    outcomes = [True, True, False, None, True]
    score = compute_score(outcomes, Decimal("2.00"), Decimal("0.50"))
    assert isinstance(score, Decimal)
    assert score == Decimal("5.50")


def test_compute_score_floored_at_zero() -> None:
    outcomes = [False, False, False, True]
    score = compute_score(outcomes, Decimal("1.00"), Decimal("1.00"))
    assert isinstance(score, Decimal)
    assert score == Decimal("0.00")


def test_compute_score_all_unanswered_is_zero() -> None:
    score = compute_score([None, None], Decimal("3.00"), Decimal("1.50"))
    assert score == Decimal("0.00")
