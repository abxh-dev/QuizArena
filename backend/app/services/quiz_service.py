from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.enums import QuestionSource, UserRole
from app.models.question import Question
from app.models.quiz import Quiz
from app.models.user import User
from app.repositories.question_repository import QuestionRepository
from app.repositories.quiz_repository import QuizRepository
from app.schemas.question import QuestionCreate
from app.schemas.quiz import QuizCreate, QuizResponse, QuizUpdate


class QuizService:
    def __init__(self, db: Session) -> None:
        self.quiz_repo = QuizRepository(db)
        self.question_repo = QuestionRepository(db)

    @staticmethod
    def _to_quiz_response(quiz: Quiz, nb_questions: int) -> QuizResponse:
        return QuizResponse(
            id=quiz.id,
            titre=quiz.titre,
            duree_max_sec=quiz.duree_max_sec,
            pts_bonne=quiz.pts_bonne,
            pts_mauvaise=quiz.pts_mauvaise,
            nb_facile=quiz.nb_facile,
            nb_moyen=quiz.nb_moyen,
            nb_difficile=quiz.nb_difficile,
            publie=quiz.publie,
            nb_questions=nb_questions,
        )

    def _get_owned_quiz_or_403(self, quiz_id: int, teacher: User) -> Quiz:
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
        return quiz

    def list_quizzes(self, current_user: User) -> list[QuizResponse]:
        if current_user.role == UserRole.ENSEIGNANT:
            rows = self.quiz_repo.list_by_teacher(current_user.id)
        else:
            rows = self.quiz_repo.list_published()
        return [self._to_quiz_response(quiz, count) for quiz, count in rows]

    def get_quiz(self, quiz_id: int, current_user: User) -> QuizResponse:
        row = self.quiz_repo.get_with_question_count(quiz_id)
        if row is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Quiz introuvable.",
            )
        quiz, count = row
        if current_user.role == UserRole.ENSEIGNANT:
            if quiz.enseignant_id != current_user.id:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Vous n'êtes pas propriétaire de ce quiz.",
                )
        elif not quiz.publie:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Ce quiz n'est pas publié.",
            )
        return self._to_quiz_response(quiz, count)

    def create_quiz(self, payload: QuizCreate, teacher: User) -> QuizResponse:
        quiz = Quiz(
            enseignant_id=teacher.id,
            titre=payload.titre,
            duree_max_sec=payload.duree_max_sec,
            pts_bonne=payload.pts_bonne,
            pts_mauvaise=payload.pts_mauvaise,
            nb_facile=payload.nb_facile,
            nb_moyen=payload.nb_moyen,
            nb_difficile=payload.nb_difficile,
            publie=payload.publie,
        )
        created = self.quiz_repo.create(quiz)
        return self._to_quiz_response(created, 0)

    def update_quiz(
        self, quiz_id: int, payload: QuizUpdate, teacher: User
    ) -> QuizResponse:
        quiz = self._get_owned_quiz_or_403(quiz_id, teacher)
        updates = payload.model_dump(exclude_unset=True)
        for field, value in updates.items():
            setattr(quiz, field, value)

        if quiz.nb_facile + quiz.nb_moyen + quiz.nb_difficile < 1:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Le quiz doit comporter au moins 1 question à tirer.",
            )

        updated = self.quiz_repo.save(quiz)
        row = self.quiz_repo.get_with_question_count(updated.id)
        count = row[1] if row else 0
        return self._to_quiz_response(updated, count)

    def delete_quiz(self, quiz_id: int, teacher: User) -> None:
        quiz = self._get_owned_quiz_or_403(quiz_id, teacher)
        self.quiz_repo.delete(quiz)

    def list_questions(self, quiz_id: int, teacher: User) -> list[Question]:
        self._get_owned_quiz_or_403(quiz_id, teacher)
        return self.question_repo.list_by_quiz(quiz_id)

    def add_question(
        self, quiz_id: int, payload: QuestionCreate, teacher: User
    ) -> Question:
        self._get_owned_quiz_or_403(quiz_id, teacher)
        return self.question_repo.create_question(
            quiz_id=quiz_id,
            enonce=payload.enonce,
            difficulte=payload.difficulte,
            source=QuestionSource.MANUEL,
            choix_items=[(c.texte, c.est_correct) for c in payload.choix],
        )

    def delete_question(self, question_id: int, teacher: User) -> None:
        question = self.question_repo.get_by_id_with_quiz(question_id)
        if question is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Question introuvable.",
            )
        if question.quiz.enseignant_id != teacher.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Vous n'êtes pas propriétaire de ce quiz.",
            )
        self.question_repo.delete(question)
