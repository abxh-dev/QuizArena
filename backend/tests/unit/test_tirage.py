import random
from dataclasses import dataclass

import pytest

from app.models.enums import QuestionDifficulte
from app.services.tirage import InsufficientQuestionsError, draw_questions


@dataclass
class DummyQuestion:
    id: int
    difficulte: QuestionDifficulte


def _build_pool() -> list[DummyQuestion]:
    pool: list[DummyQuestion] = []
    for idx in range(1, 6):
        pool.append(DummyQuestion(id=idx, difficulte=QuestionDifficulte.FACILE))
    for idx in range(6, 11):
        pool.append(DummyQuestion(id=idx, difficulte=QuestionDifficulte.MOYEN))
    for idx in range(11, 16):
        pool.append(DummyQuestion(id=idx, difficulte=QuestionDifficulte.DIFFICILE))
    return pool


def test_tirage_respects_quotas() -> None:
    pool = _build_pool()
    drawn = draw_questions(
        pool, nb_facile=2, nb_moyen=3, nb_difficile=1, rng=random.Random(42)
    )
    assert len(drawn) == 6
    assert sum(1 for q in drawn if q.difficulte == QuestionDifficulte.FACILE) == 2
    assert sum(1 for q in drawn if q.difficulte == QuestionDifficulte.MOYEN) == 3
    assert sum(1 for q in drawn if q.difficulte == QuestionDifficulte.DIFFICILE) == 1
    assert len({q.id for q in drawn}) == 6


def test_tirage_is_deterministic_with_seed() -> None:
    pool = _build_pool()
    first = draw_questions(pool, 2, 2, 2, rng=random.Random(123))
    second = draw_questions(pool, 2, 2, 2, rng=random.Random(123))
    assert [q.id for q in first] == [q.id for q in second]


def test_tirage_insufficient_pool_raises() -> None:
    pool = _build_pool()
    with pytest.raises(InsufficientQuestionsError):
        draw_questions(
            pool, nb_facile=10, nb_moyen=1, nb_difficile=0, rng=random.Random(1)
        )
