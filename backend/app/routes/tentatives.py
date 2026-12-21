from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, get_db, require_role
from app.models.enums import UserRole
from app.models.user import User
from app.schemas.tentative import (
    LeaderboardEntryResponse,
    SubmitTentativeRequest,
    SubmitTentativeResponse,
    TentativeEnCoursResponse,
    TentativeTermineeResponse,
)
from app.services.tentative_service import TentativeService

router = APIRouter(tags=["tentatives"])

require_student = require_role(UserRole.ETUDIANT)


@router.post(
    "/quiz/{quiz_id}/tentatives",
    response_model=TentativeEnCoursResponse,
    status_code=status.HTTP_201_CREATED,
)
def start_attempt(
    quiz_id: int,
    student: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> TentativeEnCoursResponse:
    return TentativeService(db).start_attempt(quiz_id, student)


@router.get(
    "/tentatives/{tentative_id}",
    response_model=TentativeEnCoursResponse | TentativeTermineeResponse,
)
def get_attempt(
    tentative_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TentativeEnCoursResponse | TentativeTermineeResponse:
    return TentativeService(db).get_attempt(tentative_id, current_user)


@router.post(
    "/tentatives/{tentative_id}/soumettre",
    response_model=SubmitTentativeResponse,
)
def submit_attempt(
    tentative_id: int,
    payload: SubmitTentativeRequest,
    student: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> SubmitTentativeResponse:
    return TentativeService(db).submit_attempt(tentative_id, payload, student)


@router.get(
    "/quiz/{quiz_id}/leaderboard",
    response_model=list[LeaderboardEntryResponse],
)
def get_leaderboard(
    quiz_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[LeaderboardEntryResponse]:
    return TentativeService(db).get_leaderboard(quiz_id, current_user)
