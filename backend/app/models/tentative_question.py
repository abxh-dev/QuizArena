from sqlalchemy import ForeignKey, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class TentativeQuestion(Base):
    __tablename__ = "tentative_questions"

    tentative_id: Mapped[int] = mapped_column(
        ForeignKey("tentatives.id", ondelete="CASCADE"),
        primary_key=True,
        index=True,
    )
    question_id: Mapped[int] = mapped_column(
        ForeignKey("questions.id", ondelete="CASCADE"),
        primary_key=True,
        index=True,
    )
    ordre: Mapped[int] = mapped_column(Integer, nullable=False)

    tentative = relationship("Tentative", back_populates="tentative_questions")
    question = relationship("Question")
