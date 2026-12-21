from datetime import datetime

from pydantic import BaseModel

from app.models.enums import TentativeStatut
from app.schemas.common import JsonDecimal
from app.schemas.question import QuestionPublicResponse


class TentativeEnCoursResponse(BaseModel):
    tentative_id: int
    deadline: datetime
    questions: list[QuestionPublicResponse]


class SubmitTentativeRequest(BaseModel):
    reponses: dict[int, int | None]


class SubmitTentativeResponse(BaseModel):
    statut: TentativeStatut
    score: JsonDecimal


class TentativeDetailItem(BaseModel):
    question_id: int
    enonce: str
    choix_donne: str | None
    bonne_reponse: str
    est_correcte: bool


class TentativeTermineeResponse(BaseModel):
    id: int
    statut: TentativeStatut
    score: JsonDecimal
    details: list[TentativeDetailItem]


class LeaderboardEntryResponse(BaseModel):
    rang: int
    etudiant: str
    score: JsonDecimal
    submitted_at: datetime
