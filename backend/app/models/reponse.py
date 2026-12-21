from sqlalchemy import Boolean, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Reponse(Base):
    __tablename__ = "reponses"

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
    choix_id: Mapped[int | None] = mapped_column(
        ForeignKey("choix.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    est_correcte: Mapped[bool | None] = mapped_column(Boolean, nullable=True)

    tentative = relationship("Tentative", back_populates="reponses")
    question = relationship("Question")
    choix = relationship("Choix")
