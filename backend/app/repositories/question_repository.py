from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.models.choix import Choix
from app.models.enums import QuestionDifficulte, QuestionSource
from app.models.question import Question


class QuestionRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list_by_quiz(self, quiz_id: int) -> list[Question]:
        stmt = (
            select(Question)
            .options(selectinload(Question.choix))
            .where(Question.quiz_id == quiz_id)
            .order_by(Question.id.asc())
        )
        return list(self.db.scalars(stmt).all())

    def get_by_id_with_quiz(self, question_id: int) -> Question | None:
        stmt = (
            select(Question)
            .options(joinedload(Question.quiz), selectinload(Question.choix))
            .where(Question.id == question_id)
        )
        return self.db.scalar(stmt)

    def get_enonces_for_quiz(self, quiz_id: int) -> set[str]:
        stmt = select(Question.enonce).where(Question.quiz_id == quiz_id)
        return {" ".join(e.split()).lower() for e in self.db.scalars(stmt).all()}

    def create_question(
        self,
        quiz_id: int,
        enonce: str,
        difficulte: QuestionDifficulte,
        source: QuestionSource,
        choix_items: list[tuple[str, bool]],
    ) -> Question:
        question = Question(
            quiz_id=quiz_id,
            enonce=enonce,
            difficulte=difficulte,
            source=source,
            choix=[
                Choix(texte=texte, est_correct=est_correct)
                for texte, est_correct in choix_items
            ],
        )
        self.db.add(question)
        self.db.commit()
        self.db.refresh(question)
        return self.get_by_id_with_quiz(question.id) or question

    def bulk_create_questions(
        self,
        quiz_id: int,
        items: list[
            tuple[str, QuestionDifficulte, QuestionSource, list[tuple[str, bool]]]
        ],
    ) -> int:
        questions = [
            Question(
                quiz_id=quiz_id,
                enonce=enonce,
                difficulte=difficulte,
                source=source,
                choix=[
                    Choix(texte=texte, est_correct=est_correct)
                    for texte, est_correct in choix_items
                ],
            )
            for enonce, difficulte, source, choix_items in items
        ]
        self.db.add_all(questions)
        self.db.commit()
        return len(questions)

    def delete(self, question: Question) -> None:
        self.db.delete(question)
        self.db.commit()
