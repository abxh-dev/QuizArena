from collections.abc import Iterable
from decimal import Decimal


def compute_score(
    outcomes: Iterable[bool | None],
    pts_bonne: Decimal,
    pts_mauvaise: Decimal,
) -> Decimal:
    """Compute weighted quiz score floored at 0 using Decimal arithmetic only."""
    total = Decimal("0.00")
    for is_correct in outcomes:
        if is_correct is True:
            total += pts_bonne
        elif is_correct is False:
            total -= pts_mauvaise

    if total < Decimal("0"):
        return Decimal("0.00")
    return total.quantize(Decimal("0.01"))
