import random
from collections.abc import Sequence
from typing import Protocol, TypeVar

from app.models.enums import QuestionDifficulte


class HasDifficulte(Protocol):
    @property
    def difficulte(self) -> QuestionDifficulte | str: ...


T = TypeVar("T", bound=HasDifficulte)


class InsufficientQuestionsError(ValueError):
    """Raised when the question pool does not satisfy the requested quotas."""


def _normalize_difficulty(value: QuestionDifficulte | str) -> QuestionDifficulte:
    if isinstance(value, QuestionDifficulte):
        return value
    return QuestionDifficulte(str(value))


def draw_questions(
    pool: Sequence[T],
    nb_facile: int,
    nb_moyen: int,
    nb_difficile: int,
    rng: random.Random | None = None,
) -> list[T]:
    """Randomly draw questions matching exact difficulty quotas."""
    buckets: dict[QuestionDifficulte, list[T]] = {
        QuestionDifficulte.FACILE: [],
        QuestionDifficulte.MOYEN: [],
        QuestionDifficulte.DIFFICILE: [],
    }
    for question in pool:
        diff = _normalize_difficulty(question.difficulte)
        buckets[diff].append(question)

    quotas = {
        QuestionDifficulte.FACILE: nb_facile,
        QuestionDifficulte.MOYEN: nb_moyen,
        QuestionDifficulte.DIFFICILE: nb_difficile,
    }

    for diff, needed in quotas.items():
        if needed < 0:
            raise InsufficientQuestionsError(
                f"Le quota pour {diff.value} ne peut pas être négatif."
            )
        available = len(buckets[diff])
        if available < needed:
            raise InsufficientQuestionsError(
                f"Pool insuffisant pour {diff.value} : "
                f"{available} disponible(s), {needed} requis."
            )

    generator = rng if rng is not None else random.Random()
    selected: list[T] = []
    for diff in (
        QuestionDifficulte.FACILE,
        QuestionDifficulte.MOYEN,
        QuestionDifficulte.DIFFICILE,
    ):
        needed = quotas[diff]
        if needed > 0:
            selected.extend(generator.sample(buckets[diff], needed))

    generator.shuffle(selected)
    return selected
