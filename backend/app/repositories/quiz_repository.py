from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.models.question import Question
from app.models.quiz import Quiz


class QuizRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id(self, quiz_id: int) -> Quiz | None:
        stmt = select(Quiz).where(Quiz.id == quiz_id)
        return self.db.scalar(stmt)

    def get_with_question_count(self, quiz_id: int) -> tuple[Quiz, int] | None:
        stmt = (
            select(Quiz, func.count(Question.id))
            .outerjoin(Question, Question.quiz_id == Quiz.id)
            .where(Quiz.id == quiz_id)
            .group_by(Quiz.id)
        )
        row = self.db.execute(stmt).first()
        if row is None:
            return None
        return row[0], int(row[1])

    def list_by_teacher(self, enseignant_id: int) -> list[tuple[Quiz, int]]:
        stmt = (
            select(Quiz, func.count(Question.id))
            .outerjoin(Question, Question.quiz_id == Quiz.id)
            .where(Quiz.enseignant_id == enseignant_id)
            .group_by(Quiz.id)
            .order_by(Quiz.id.desc())
        )
        return [(row[0], int(row[1])) for row in self.db.execute(stmt).all()]

    def list_published(self) -> list[tuple[Quiz, int]]:
        stmt = (
            select(Quiz, func.count(Question.id))
            .outerjoin(Question, Question.quiz_id == Quiz.id)
            .where(Quiz.publie.is_(True))
            .group_by(Quiz.id)
            .order_by(Quiz.id.desc())
        )
        return [(row[0], int(row[1])) for row in self.db.execute(stmt).all()]

    def get_with_questions(self, quiz_id: int) -> Quiz | None:
        stmt = (
            select(Quiz)
            .options(selectinload(Quiz.questions).selectinload(Question.choix))
            .where(Quiz.id == quiz_id)
        )
        return self.db.scalar(stmt)

    def create(self, quiz: Quiz) -> Quiz:
        self.db.add(quiz)
        self.db.commit()
        self.db.refresh(quiz)
        return quiz

    def save(self, quiz: Quiz) -> Quiz:
        self.db.add(quiz)
        self.db.commit()
        self.db.refresh(quiz)
        return quiz

    def delete(self, quiz: Quiz) -> None:
        self.db.delete(quiz)
        self.db.commit()
