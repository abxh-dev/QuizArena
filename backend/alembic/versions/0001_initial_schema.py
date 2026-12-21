"""Initial QuizArena schema.

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-21 00:05:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0001_initial_schema"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("password_hash", sa.String(length=255), nullable=False),
        sa.Column(
            "role",
            sa.Enum("ENSEIGNANT", "ETUDIANT", name="userrole", native_enum=False),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_users_email", "users", ["email"], unique=True)
    op.create_index("ix_users_id", "users", ["id"], unique=False)
    op.create_index("ix_users_role", "users", ["role"], unique=False)

    op.create_table(
        "quizzes",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("enseignant_id", sa.Integer(), nullable=False),
        sa.Column("titre", sa.String(length=255), nullable=False),
        sa.Column("duree_max_sec", sa.Integer(), nullable=False),
        sa.Column("pts_bonne", sa.Numeric(precision=10, scale=2), nullable=False),
        sa.Column("pts_mauvaise", sa.Numeric(precision=10, scale=2), nullable=False),
        sa.Column("nb_facile", sa.Integer(), nullable=False),
        sa.Column("nb_moyen", sa.Integer(), nullable=False),
        sa.Column("nb_difficile", sa.Integer(), nullable=False),
        sa.Column("publie", sa.Boolean(), nullable=False),
        sa.ForeignKeyConstraint(["enseignant_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_quizzes_enseignant_id", "quizzes", ["enseignant_id"])
    op.create_index("ix_quizzes_id", "quizzes", ["id"])
    op.create_index("ix_quizzes_publie", "quizzes", ["publie"])

    op.create_table(
        "questions",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("quiz_id", sa.Integer(), nullable=False),
        sa.Column("enonce", sa.Text(), nullable=False),
        sa.Column(
            "difficulte",
            sa.Enum(
                "FACILE",
                "MOYEN",
                "DIFFICILE",
                name="questiondifficulte",
                native_enum=False,
            ),
            nullable=False,
        ),
        sa.Column(
            "source",
            sa.Enum(
                "MANUEL", "CSV", "OPENTDB", name="questionsource", native_enum=False
            ),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["quiz_id"], ["quizzes.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_questions_difficulte", "questions", ["difficulte"])
    op.create_index("ix_questions_id", "questions", ["id"])
    op.create_index(
        "ix_questions_quiz_difficulte", "questions", ["quiz_id", "difficulte"]
    )
    op.create_index("ix_questions_quiz_id", "questions", ["quiz_id"])

    op.create_table(
        "choix",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("question_id", sa.Integer(), nullable=False),
        sa.Column("texte", sa.Text(), nullable=False),
        sa.Column("est_correct", sa.Boolean(), nullable=False),
        sa.ForeignKeyConstraint(["question_id"], ["questions.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_choix_id", "choix", ["id"])
    op.create_index("ix_choix_question_id", "choix", ["question_id"])

    op.create_table(
        "tentatives",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("quiz_id", sa.Integer(), nullable=False),
        sa.Column("etudiant_id", sa.Integer(), nullable=False),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("submitted_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "statut",
            sa.Enum(
                "EN_COURS",
                "CORRIGEE",
                "EXPIREE",
                name="tentativestatut",
                native_enum=False,
            ),
            nullable=False,
        ),
        sa.Column("score", sa.Numeric(precision=10, scale=2), nullable=True),
        sa.ForeignKeyConstraint(["etudiant_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["quiz_id"], ["quizzes.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_tentatives_etudiant_id", "tentatives", ["etudiant_id"])
    op.create_index(
        "ix_tentatives_etudiant_statut", "tentatives", ["etudiant_id", "statut"]
    )
    op.create_index("ix_tentatives_id", "tentatives", ["id"])
    op.create_index("ix_tentatives_quiz_id", "tentatives", ["quiz_id"])
    op.create_index(
        "ix_tentatives_quiz_score",
        "tentatives",
        ["quiz_id", sa.text("score DESC")],
    )
    op.create_index("ix_tentatives_statut", "tentatives", ["statut"])
    op.create_index(
        "uq_tentative_en_cours",
        "tentatives",
        ["etudiant_id", "quiz_id"],
        unique=True,
        postgresql_where=sa.text("statut = 'EN_COURS'"),
        sqlite_where=sa.text("statut = 'EN_COURS'"),
    )

    op.create_table(
        "rapports_import",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("quiz_id", sa.Integer(), nullable=False),
        sa.Column("total", sa.Integer(), nullable=False),
        sa.Column("acceptees", sa.Integer(), nullable=False),
        sa.Column("rejets", sa.JSON(), nullable=False),
        sa.ForeignKeyConstraint(["quiz_id"], ["quizzes.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_rapports_import_id", "rapports_import", ["id"])
    op.create_index("ix_rapports_import_quiz_id", "rapports_import", ["quiz_id"])

    op.create_table(
        "tentative_questions",
        sa.Column("tentative_id", sa.Integer(), nullable=False),
        sa.Column("question_id", sa.Integer(), nullable=False),
        sa.Column("ordre", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(["question_id"], ["questions.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(
            ["tentative_id"], ["tentatives.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("tentative_id", "question_id"),
    )
    op.create_index(
        "ix_tentative_questions_question_id", "tentative_questions", ["question_id"]
    )
    op.create_index(
        "ix_tentative_questions_tentative_id",
        "tentative_questions",
        ["tentative_id"],
    )

    op.create_table(
        "reponses",
        sa.Column("tentative_id", sa.Integer(), nullable=False),
        sa.Column("question_id", sa.Integer(), nullable=False),
        sa.Column("choix_id", sa.Integer(), nullable=True),
        sa.Column("est_correcte", sa.Boolean(), nullable=True),
        sa.ForeignKeyConstraint(["choix_id"], ["choix.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["question_id"], ["questions.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(
            ["tentative_id"], ["tentatives.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("tentative_id", "question_id"),
    )
    op.create_index("ix_reponses_choix_id", "reponses", ["choix_id"])
    op.create_index("ix_reponses_question_id", "reponses", ["question_id"])
    op.create_index("ix_reponses_tentative_id", "reponses", ["tentative_id"])


def downgrade() -> None:
    op.drop_table("reponses")
    op.drop_table("tentative_questions")
    op.drop_table("rapports_import")
    op.drop_index("uq_tentative_en_cours", table_name="tentatives")
    op.drop_table("tentatives")
    op.drop_table("choix")
    op.drop_table("questions")
    op.drop_table("quizzes")
    op.drop_table("users")
