from sqlalchemy import Boolean, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Choix(Base):
    __tablename__ = "choix"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    question_id: Mapped[int] = mapped_column(
        ForeignKey("questions.id", ondelete="CASCADE"), nullable=False, index=True
    )
    texte: Mapped[str] = mapped_column(Text, nullable=False)
    est_correct: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    question = relationship("Question", back_populates="choix")
