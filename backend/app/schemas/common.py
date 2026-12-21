from decimal import Decimal
from typing import Annotated

from pydantic import PlainSerializer

JsonDecimal = Annotated[
    Decimal,
    PlainSerializer(
        lambda v: int(v) if v == int(v) else float(v),
        return_type=float,
        when_used="json",
    ),
]
