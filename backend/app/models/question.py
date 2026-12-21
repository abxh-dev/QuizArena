from sqlalchemy import Enum as SAEnum
from sqlalchemy import ForeignKey, Index, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import QuestionDifficulte, QuestionSource


class Question(Base):
    __tablename__ = "questions"
    __table_args__ = (Index("ix_questions_quiz_difficulte", "quiz_id", "difficulte"),)

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    quiz_id: Mapped[int] = mapped_column(
        ForeignKey("quizzes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    enonce: Mapped[str] = mapped_column(Text, nullable=False)
    difficulte: Mapped[QuestionDifficulte] = mapped_column(
        SAEnum(QuestionDifficulte, native_enum=False, length=20),
        nullable=False,
        index=True,
    )
    source: Mapped[QuestionSource] = mapped_column(
        SAEnum(QuestionSource, native_enum=False, length=20),
        nullable=False,
        default=QuestionSource.MANUEL,
    )

    quiz = relationship("Quiz", back_populates="questions")
    choix = relationship(
        "Choix",
        back_populates="question",
        cascade="all, delete-orphan",
        order_by="Choix.id",
    )
