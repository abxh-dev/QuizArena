import html
import random

import httpx
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.enums import QuestionDifficulte, QuestionSource
from app.models.user import User
from app.repositories.question_repository import QuestionRepository
from app.repositories.quiz_repository import QuizRepository
from app.schemas.imports import OpenTdbImportRequest, OpenTdbImportResponse

OPENTDB_CATEGORY_CS = 18

OPENTDB_DIFFICULTY_MAP: dict[str, QuestionDifficulte] = {
    "easy": QuestionDifficulte.FACILE,
    "medium": QuestionDifficulte.MOYEN,
    "hard": QuestionDifficulte.DIFFICILE,
}


class OpenTdbService:
    def __init__(
        self,
        db: Session,
        http_client: httpx.Client | None = None,
    ) -> None:
        self.quiz_repo = QuizRepository(db)
        self.question_repo = QuestionRepository(db)
        self.http_client = http_client

    def _fetch_questions(
        self, amount: int, difficulty: str | None
    ) -> list[dict[str, object]]:
        settings = get_settings()
        params: dict[str, object] = {
            "amount": amount,
            "category": OPENTDB_CATEGORY_CS,
        }
        if difficulty:
            params["difficulty"] = difficulty

        service_unavailable = HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Le service externe Open Trivia DB est temporairement indisponible.",
        )

        try:
            if self.http_client is not None:
                response = self.http_client.get(
                    settings.opentdb_base_url,
                    params=params,
                    timeout=settings.opentdb_timeout_sec,
                )
            else:
                with httpx.Client(timeout=settings.opentdb_timeout_sec) as client:
                    response = client.get(settings.opentdb_base_url, params=params)
        except httpx.HTTPError as exc:
            raise service_unavailable from exc

        if response.status_code != status.HTTP_200_OK:
            raise service_unavailable

        try:
            data = response.json()
        except ValueError as exc:
            raise service_unavailable from exc

        if not isinstance(data, dict) or data.get("response_code") != 0:
            raise service_unavailable

        results = data.get("results")
        if not isinstance(results, list):
            raise service_unavailable

        return results

    def import_questions(
        self,
        quiz_id: int,
        payload: OpenTdbImportRequest,
        teacher: User,
    ) -> OpenTdbImportResponse:
        quiz = self.quiz_repo.get_by_id(quiz_id)
        if quiz is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Quiz introuvable.",
            )
        if quiz.enseignant_id != teacher.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Vous n'êtes pas propriétaire de ce quiz.",
            )

        raw_results = self._fetch_questions(payload.amount, payload.difficulty)
        items: list[
            tuple[str, QuestionDifficulte, QuestionSource, list[tuple[str, bool]]]
        ] = []

        for entry in raw_results:
            raw_question = str(entry.get("question", ""))
            enonce = " ".join(html.unescape(raw_question).split())
            correct = html.unescape(str(entry.get("correct_answer", ""))).strip()
            incorrect_raw = entry.get("incorrect_answers", [])
            if not enonce or not correct or not isinstance(incorrect_raw, list):
                continue

            incorrect = [
                html.unescape(str(ans)).strip()
                for ans in incorrect_raw
                if str(ans).strip()
            ]
            if not incorrect:
                continue

            raw_diff = str(entry.get("difficulty", "medium")).strip().lower()
            difficulte = OPENTDB_DIFFICULTY_MAP.get(raw_diff, QuestionDifficulte.MOYEN)

            choices = [(correct, True), *((ans, False) for ans in incorrect)]
            random.shuffle(choices)
            items.append((enonce, difficulte, QuestionSource.OPENTDB, choices))

        acceptees = 0
        if items:
            acceptees = self.question_repo.bulk_create_questions(quiz_id, items)

        return OpenTdbImportResponse(acceptees=acceptees)
