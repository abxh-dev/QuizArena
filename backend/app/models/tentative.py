from datetime import datetime
from decimal import Decimal

from sqlalchemy import Enum as SAEnum
from sqlalchemy import ForeignKey, Index, Numeric, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, TZDateTime
from app.models.enums import TentativeStatut


class Tentative(Base):
    __tablename__ = "tentatives"
    __table_args__ = (
        Index("ix_tentatives_quiz_score", "quiz_id", text("score DESC")),
        Index("ix_tentatives_etudiant_statut", "etudiant_id", "statut"),
        Index(
            "uq_tentative_en_cours",
            "etudiant_id",
            "quiz_id",
            unique=True,
            postgresql_where=text("statut = 'EN_COURS'"),
            sqlite_where=text("statut = 'EN_COURS'"),
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    quiz_id: Mapped[int] = mapped_column(
        ForeignKey("quizzes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    etudiant_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    started_at: Mapped[datetime] = mapped_column(TZDateTime, nullable=False)
    submitted_at: Mapped[datetime | None] = mapped_column(TZDateTime, nullable=True)
    statut: Mapped[TentativeStatut] = mapped_column(
        SAEnum(TentativeStatut, native_enum=False, length=20),
        nullable=False,
        default=TentativeStatut.EN_COURS,
        index=True,
    )
    score: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)

    quiz = relationship("Quiz", back_populates="tentatives")
    etudiant = relationship("User", back_populates="tentatives")
    tentative_questions = relationship(
        "TentativeQuestion",
        back_populates="tentative",
        cascade="all, delete-orphan",
        order_by="TentativeQuestion.ordre",
    )
    reponses = relationship(
        "Reponse",
        back_populates="tentative",
        cascade="all, delete-orphan",
    )
