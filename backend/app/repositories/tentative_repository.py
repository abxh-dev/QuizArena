from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.models.enums import TentativeStatut
from app.models.question import Question
from app.models.reponse import Reponse
from app.models.tentative import Tentative
from app.models.tentative_question import TentativeQuestion


class TentativeRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_active_for_student_quiz(
        self, etudiant_id: int, quiz_id: int
    ) -> Tentative | None:
        stmt = select(Tentative).where(
            Tentative.etudiant_id == etudiant_id,
            Tentative.quiz_id == quiz_id,
            Tentative.statut == TentativeStatut.EN_COURS,
        )
        return self.db.scalar(stmt)

    def get_by_id_full(self, tentative_id: int) -> Tentative | None:
        stmt = (
            select(Tentative)
            .options(
                joinedload(Tentative.quiz),
                selectinload(Tentative.tentative_questions)
                .joinedload(TentativeQuestion.question)
                .selectinload(Question.choix),
                selectinload(Tentative.reponses).joinedload(Reponse.choix),
            )
            .where(Tentative.id == tentative_id)
        )
        return self.db.scalar(stmt)

    def get_by_id_for_update(self, tentative_id: int) -> Tentative | None:
        stmt = (
            select(Tentative)
            .options(
                joinedload(Tentative.quiz),
                selectinload(Tentative.tentative_questions)
                .joinedload(TentativeQuestion.question)
                .selectinload(Question.choix),
            )
            .where(Tentative.id == tentative_id)
            .with_for_update()
        )
        return self.db.scalar(stmt)

    def create_with_questions(
        self,
        tentative: Tentative,
        question_ids: list[int],
    ) -> Tentative:
        self.db.add(tentative)
        self.db.flush()

        for ordre, question_id in enumerate(question_ids, start=1):
            self.db.add(
                TentativeQuestion(
                    tentative_id=tentative.id,
                    question_id=question_id,
                    ordre=ordre,
                )
            )
        self.db.commit()
        return self.get_by_id_full(tentative.id) or tentative

    def save_submission(
        self,
        tentative: Tentative,
        reponses: list[Reponse],
    ) -> Tentative:
        self.db.add(tentative)
        self.db.add_all(reponses)
        self.db.commit()
        self.db.refresh(tentative)
        return tentative

    def list_corrected_for_leaderboard(self, quiz_id: int) -> list[Tentative]:
        stmt = (
            select(Tentative)
            .options(joinedload(Tentative.etudiant))
            .where(
                Tentative.quiz_id == quiz_id,
                Tentative.statut == TentativeStatut.CORRIGEE,
            )
            .order_by(Tentative.score.desc(), Tentative.submitted_at.asc())
        )
        return list(self.db.scalars(stmt).all())
