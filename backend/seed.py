from datetime import datetime, timedelta, timezone
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

import app.models  # noqa: F401
from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models.choix import Choix
from app.models.enums import (
    QuestionDifficulte,
    QuestionSource,
    TentativeStatut,
    UserRole,
)
from app.models.question import Question
from app.models.quiz import Quiz
from app.models.reponse import Reponse
from app.models.tentative import Tentative
from app.models.tentative_question import TentativeQuestion
from app.models.user import User

DEMO_PASSWORD = "Password123"
SEED_QUIZ_TITLE = "QuizArena — Génie Logiciel & Python"

SEED_QUESTIONS: list[tuple[str, QuestionDifficulte, list[tuple[str, bool]]]] = [
    # 5 FACILE
    (
        (
            "Quel principe SOLID recommande qu'une classe "
            "n'ait qu'une seule responsabilité ?"
        ),
        QuestionDifficulte.FACILE,
        [
            ("Single Responsibility Principle (SRP)", True),
            ("Open/Closed Principle (OCP)", False),
            ("Liskov Substitution Principle (LSP)", False),
            ("Dependency Inversion Principle (DIP)", False),
        ],
    ),
    (
        "Quel code HTTP indique qu'une ressource vient d'être créée ?",
        QuestionDifficulte.FACILE,
        [
            ("201 Created", True),
            ("200 OK", False),
            ("204 No Content", False),
            ("400 Bad Request", False),
        ],
    ),
    (
        "Quel mot-clé Python permet de définir une fonction ?",
        QuestionDifficulte.FACILE,
        [
            ("def", True),
            ("func", False),
            ("function", False),
            ("lambda_fn", False),
        ],
    ),
    (
        (
            "Quel outil formate automatiquement le code Python "
            "selon une longueur de ligne fixe ?"
        ),
        QuestionDifficulte.FACILE,
        [
            ("Black", True),
            ("Pytest", False),
            ("Alembic", False),
            ("Uvicorn", False),
        ],
    ),
    (
        "Quel type de base de données est PostgreSQL ?",
        QuestionDifficulte.FACILE,
        [
            ("Base de données relationnelle", True),
            ("Base de données orientée graphe uniquement", False),
            ("Système de fichiers distribué", False),
            ("Cache clé-valeur en mémoire uniquement", False),
        ],
    ),
    # 5 MOYEN
    (
        (
            "Quel code HTTP doit être renvoyé en cas de conflit "
            "sur une ressource existante ?"
        ),
        QuestionDifficulte.MOYEN,
        [
            ("409 Conflict", True),
            ("401 Unauthorized", False),
            ("404 Not Found", False),
            ("503 Service Unavailable", False),
        ],
    ),
    (
        (
            "Dans SQLAlchemy 2.x, quelle option évite le problème N+1 "
            "sur une collection liée ?"
        ),
        QuestionDifficulte.MOYEN,
        [
            ("selectinload", True),
            ("autocommit", False),
            ("expire_on_commit", False),
            ("pool_pre_ping", False),
        ],
    ),
    (
        "Dans FastAPI, quel rôle joue Pydantic ?",
        QuestionDifficulte.MOYEN,
        [
            ("Validation et sérialisation des données", True),
            ("Gestion des migrations SQL", False),
            ("Hachage des mots de passe", False),
            ("Serveur ASGI de production", False),
        ],
    ),
    (
        "Quel type Python faut-il privilégier pour les scores pondérés exacts ?",
        QuestionDifficulte.MOYEN,
        [
            ("Decimal", True),
            ("float", False),
            ("complex", False),
            ("bytes", False),
        ],
    ),
    (
        (
            "Quelle méthode SQLAlchemy verrouille une ligne en base "
            "lors d'une transaction ?"
        ),
        QuestionDifficulte.MOYEN,
        [
            ("with_for_update()", True),
            ("with_lock_free()", False),
            ("as_read_only()", False),
            ("no_wait_cache()", False),
        ],
    ),
    # 5 DIFFICILE
    (
        (
            "Quelle clause PostgreSQL permet d'autoriser une seule tentative "
            "EN_COURS par étudiant et quiz ?"
        ),
        QuestionDifficulte.DIFFICILE,
        [
            ("Un index unique partiel WHERE statut = 'EN_COURS'", True),
            ("Une vue matérialisée non indexée", False),
            ("Un trigger BEFORE SELECT", False),
            ("Une contrainte CHECK sur started_at", False),
        ],
    ),
    (
        "Pourquoi utilise-t-on un salt aléatoire par mot de passe avec bcrypt ?",
        QuestionDifficulte.DIFFICILE,
        [
            ("Pour empêcher les attaques par tables arc-en-ciel", True),
            ("Pour rendre le hachage réversible côté serveur", False),
            ("Pour compresser les mots de passe en base", False),
            ("Pour éviter l'expiration des jetons JWT", False),
        ],
    ),
    (
        (
            "Quelle fonction standard Python décode les entités HTML "
            "comme &quot; ou &amp; ?"
        ),
        QuestionDifficulte.DIFFICILE,
        [
            ("html.unescape", True),
            ("urllib.parse.quote", False),
            ("json.loads", False),
            ("base64.b64decode", False),
        ],
    ),
    (
        (
            "En Python, quel encodage gère automatiquement un BOM UTF-8 "
            "en début de fichier CSV ?"
        ),
        QuestionDifficulte.DIFFICILE,
        [
            ("utf-8-sig", True),
            ("latin-1", False),
            ("ascii", False),
            ("cp1252", False),
        ],
    ),
    (
        "Pourquoi injecter un générateur random.Random dans la fonction de tirage ?",
        QuestionDifficulte.DIFFICILE,
        [
            ("Pour rendre le tirage déterministe et testable avec une graine", True),
            ("Pour accélérer les requêtes PostgreSQL", False),
            ("Pour contourner le GIL de CPython", False),
            ("Pour chiffrer les identifiants de questions", False),
        ],
    ),
]


def _get_or_create_user(db: Session, email: str, role: UserRole) -> User:
    user = db.scalar(select(User).where(User.email == email))
    if user is not None:
        return user
    user = User(
        email=email,
        password_hash=hash_password(DEMO_PASSWORD),
        role=role,
    )
    db.add(user)
    db.flush()
    return user


def _create_seeded_attempt(
    db: Session,
    quiz: Quiz,
    student: User,
    questions: list[Question],
    started_at: datetime,
    submitted_at: datetime,
    correct_count: int,
    wrong_count: int,
) -> None:
    score = quiz.pts_bonne * Decimal(correct_count) - quiz.pts_mauvaise * Decimal(
        wrong_count
    )
    if score < Decimal("0.00"):
        score = Decimal("0.00")

    tentative = Tentative(
        quiz_id=quiz.id,
        etudiant_id=student.id,
        started_at=started_at,
        submitted_at=submitted_at,
        statut=TentativeStatut.CORRIGEE,
        score=score.quantize(Decimal("0.01")),
    )
    db.add(tentative)
    db.flush()

    for idx, question in enumerate(questions, start=1):
        db.add(
            TentativeQuestion(
                tentative_id=tentative.id,
                question_id=question.id,
                ordre=idx,
            )
        )
        correct_choice = next(c for c in question.choix if c.est_correct)
        wrong_choice = next(c for c in question.choix if not c.est_correct)
        if idx <= correct_count:
            chosen_id = correct_choice.id
            est_correcte = True
        elif idx <= correct_count + wrong_count:
            chosen_id = wrong_choice.id
            est_correcte = False
        else:
            chosen_id = None
            est_correcte = None

        db.add(
            Reponse(
                tentative_id=tentative.id,
                question_id=question.id,
                choix_id=chosen_id,
                est_correcte=est_correcte,
            )
        )


def seed_database(db: Session) -> None:
    prof = _get_or_create_user(db, "prof@quizarena.fr", UserRole.ENSEIGNANT)
    etudiant1 = _get_or_create_user(db, "etudiant@quizarena.fr", UserRole.ETUDIANT)
    etudiant2 = _get_or_create_user(db, "etudiant2@quizarena.fr", UserRole.ETUDIANT)

    quiz = db.scalar(
        select(Quiz).where(
            Quiz.enseignant_id == prof.id,
            Quiz.titre == SEED_QUIZ_TITLE,
        )
    )
    if quiz is None:
        quiz = Quiz(
            enseignant_id=prof.id,
            titre=SEED_QUIZ_TITLE,
            duree_max_sec=600,
            pts_bonne=Decimal("2.00"),
            pts_mauvaise=Decimal("0.50"),
            nb_facile=2,
            nb_moyen=2,
            nb_difficile=1,
            publie=True,
        )
        db.add(quiz)
        db.flush()

    existing_questions = list(
        db.scalars(
            select(Question)
            .where(Question.quiz_id == quiz.id)
            .order_by(Question.id.asc())
        ).all()
    )
    if not existing_questions:
        for enonce, difficulte, choix_list in SEED_QUESTIONS:
            q = Question(
                quiz_id=quiz.id,
                enonce=enonce,
                difficulte=difficulte,
                source=QuestionSource.MANUEL,
                choix=[
                    Choix(texte=texte, est_correct=est_correct)
                    for texte, est_correct in choix_list
                ],
            )
            db.add(q)
            existing_questions.append(q)
        db.flush()

    existing_attempts = list(
        db.scalars(
            select(Tentative).where(
                Tentative.quiz_id == quiz.id,
                Tentative.statut == TentativeStatut.CORRIGEE,
            )
        ).all()
    )
    if not existing_attempts:
        faciles = [
            q for q in existing_questions if q.difficulte == QuestionDifficulte.FACILE
        ][:2]
        moyens = [
            q for q in existing_questions if q.difficulte == QuestionDifficulte.MOYEN
        ][:2]
        difficiles = [
            q
            for q in existing_questions
            if q.difficulte == QuestionDifficulte.DIFFICILE
        ][:1]
        sample_questions = faciles + moyens + difficiles

        base_time = datetime(2026, 12, 20, 10, 0, 0, tzinfo=timezone.utc)
        # 3 CORRIGEE attempts for leaderboard
        _create_seeded_attempt(
            db,
            quiz,
            etudiant1,
            sample_questions,
            started_at=base_time,
            submitted_at=base_time + timedelta(minutes=4),
            correct_count=3,
            wrong_count=2,
        )
        _create_seeded_attempt(
            db,
            quiz,
            etudiant1,
            sample_questions,
            started_at=base_time + timedelta(hours=1),
            submitted_at=base_time + timedelta(hours=1, minutes=3),
            correct_count=5,
            wrong_count=0,
        )
        _create_seeded_attempt(
            db,
            quiz,
            etudiant2,
            sample_questions,
            started_at=base_time + timedelta(hours=2),
            submitted_at=base_time + timedelta(hours=2, minutes=5),
            correct_count=4,
            wrong_count=1,
        )

    db.commit()


def main() -> None:
    db = SessionLocal()
    try:
        seed_database(db)
        print("Seed QuizArena terminé avec succès.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
