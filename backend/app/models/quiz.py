from decimal import Decimal

from sqlalchemy import Boolean, ForeignKey, Integer, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Quiz(Base):
    __tablename__ = "quizzes"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    enseignant_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    titre: Mapped[str] = mapped_column(String(255), nullable=False)
    duree_max_sec: Mapped[int] = mapped_column(Integer, nullable=False)
    pts_bonne: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    pts_mauvaise: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    nb_facile: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    nb_moyen: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    nb_difficile: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    publie: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, index=True
    )

    enseignant = relationship("User", back_populates="quizzes")
    questions = relationship(
        "Question", back_populates="quiz", cascade="all, delete-orphan"
    )
    tentatives = relationship(
        "Tentative", back_populates="quiz", cascade="all, delete-orphan"
    )
    rapports_import = relationship(
        "RapportImport", back_populates="quiz", cascade="all, delete-orphan"
    )
