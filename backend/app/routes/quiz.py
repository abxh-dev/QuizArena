from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, get_db, require_role
from app.models.enums import UserRole
from app.models.user import User
from app.schemas.question import QuestionCreate, QuestionEnseignantResponse
from app.schemas.quiz import QuizCreate, QuizResponse, QuizUpdate
from app.services.quiz_service import QuizService

router = APIRouter(tags=["quiz"])

require_teacher = require_role(UserRole.ENSEIGNANT)


@router.get("/quiz", response_model=list[QuizResponse])
def list_quizzes(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[QuizResponse]:
    return QuizService(db).list_quizzes(current_user)


@router.post(
    "/quiz",
    response_model=QuizResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_quiz(
    payload: QuizCreate,
    teacher: User = Depends(require_teacher),
    db: Session = Depends(get_db),
) -> QuizResponse:
    return QuizService(db).create_quiz(payload, teacher)


@router.get("/quiz/{quiz_id}", response_model=QuizResponse)
def get_quiz(
    quiz_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> QuizResponse:
    return QuizService(db).get_quiz(quiz_id, current_user)


@router.patch("/quiz/{quiz_id}", response_model=QuizResponse)
def update_quiz(
    quiz_id: int,
    payload: QuizUpdate,
    teacher: User = Depends(require_teacher),
    db: Session = Depends(get_db),
) -> QuizResponse:
    return QuizService(db).update_quiz(quiz_id, payload, teacher)


@router.delete("/quiz/{quiz_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_quiz(
    quiz_id: int,
    teacher: User = Depends(require_teacher),
    db: Session = Depends(get_db),
) -> Response:
    QuizService(db).delete_quiz(quiz_id, teacher)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get(
    "/quiz/{quiz_id}/questions",
    response_model=list[QuestionEnseignantResponse],
)
def list_quiz_questions(
    quiz_id: int,
    teacher: User = Depends(require_teacher),
    db: Session = Depends(get_db),
) -> list[QuestionEnseignantResponse]:
    questions = QuizService(db).list_questions(quiz_id, teacher)
    return [QuestionEnseignantResponse.model_validate(q) for q in questions]


@router.post(
    "/quiz/{quiz_id}/questions",
    response_model=QuestionEnseignantResponse,
    status_code=status.HTTP_201_CREATED,
)
def add_question(
    quiz_id: int,
    payload: QuestionCreate,
    teacher: User = Depends(require_teacher),
    db: Session = Depends(get_db),
) -> QuestionEnseignantResponse:
    question = QuizService(db).add_question(quiz_id, payload, teacher)
    return QuestionEnseignantResponse.model_validate(question)


@router.delete("/questions/{question_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_question(
    question_id: int,
    teacher: User = Depends(require_teacher),
    db: Session = Depends(get_db),
) -> Response:
    QuizService(db).delete_question(question_id, teacher)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
