import csv
import io
from dataclasses import dataclass

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.enums import QuestionDifficulte, QuestionSource
from app.models.user import User
from app.repositories.question_repository import QuestionRepository
from app.repositories.quiz_repository import QuizRepository
from app.repositories.rapport_import_repository import RapportImportRepository
from app.schemas.imports import CsvImportResponse, CsvRejetItem

MAX_CSV_SIZE_BYTES = 1024 * 1024  # 1 Mo
REQUIRED_CSV_HEADERS = ("enonce", "choix1", "choix2", "bonne_reponse", "difficulte")
CHOICE_HEADERS = ("choix1", "choix2", "choix3", "choix4")

DIFFICULTY_ALIASES: dict[str, QuestionDifficulte] = {
    "facile": QuestionDifficulte.FACILE,
    "easy": QuestionDifficulte.FACILE,
    "moyen": QuestionDifficulte.MOYEN,
    "medium": QuestionDifficulte.MOYEN,
    "difficile": QuestionDifficulte.DIFFICILE,
    "hard": QuestionDifficulte.DIFFICILE,
}


@dataclass(frozen=True)
class CleanedCsvQuestion:
    enonce: str
    difficulte: QuestionDifficulte
    choix: list[tuple[str, bool]]


def normalize_enonce(value: str) -> str:
    return " ".join(value.split())


def clean_csv_row(
    row_by_name: dict[str, str],
    existing_enonces: set[str],
) -> tuple[CleanedCsvQuestion | None, str | None]:
    """Pure function: clean, normalize, and validate a single CSV row."""
    enonce = normalize_enonce(row_by_name.get("enonce", ""))
    if not enonce:
        return None, "Énoncé vide : la question doit contenir un texte."

    if enonce.lower() in existing_enonces:
        return None, "Doublon d'énoncé : cette question existe déjà dans le quiz."

    raw_choices = [row_by_name.get(col, "").strip() for col in CHOICE_HEADERS]
    non_empty_choices = [
        (idx + 1, texte) for idx, texte in enumerate(raw_choices) if texte
    ]
    if len(non_empty_choices) < 2:
        return None, "Moins de 2 choix de réponse non vides."

    seen_choices: set[str] = set()
    for _, texte in non_empty_choices:
        if texte in seen_choices:
            return None, "Choix de réponse en double."
        seen_choices.add(texte)

    raw_bonne = row_by_name.get("bonne_reponse", "").strip()
    if not raw_bonne.isdigit():
        return (
            None,
            f'Bonne réponse invalide "{raw_bonne}" (numéro attendu à partir de 1).',
        )

    bonne_num = int(raw_bonne)
    if bonne_num < 1 or bonne_num > len(raw_choices) or not raw_choices[bonne_num - 1]:
        return (
            None,
            f"Bonne réponse hors plage ou pointant vers un choix vide ({raw_bonne}).",
        )

    raw_diff = row_by_name.get("difficulte", "").strip()
    difficulte = DIFFICULTY_ALIASES.get(raw_diff.lower())
    if difficulte is None:
        return (
            None,
            f'Difficulté inconnue "{raw_diff}" '
            "(attendu : FACILE, MOYEN ou DIFFICILE).",
        )

    cleaned = CleanedCsvQuestion(
        enonce=enonce,
        difficulte=difficulte,
        choix=[(texte, pos == bonne_num) for pos, texte in non_empty_choices],
    )
    return cleaned, None


class ImportCsvService:
    def __init__(self, db: Session) -> None:
        self.quiz_repo = QuizRepository(db)
        self.question_repo = QuestionRepository(db)
        self.rapport_repo = RapportImportRepository(db)

    def import_csv(
        self, quiz_id: int, raw_bytes: bytes, teacher: User
    ) -> CsvImportResponse:
        quiz = self.quiz_repo.get_by_id(quiz_id)
        if quiz is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Quiz introuvable.",
            )
        if quiz.enseignant_id != teacher.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Vous n'êtes pas propriétaire de ce quiz.",
            )

        if len(raw_bytes) > MAX_CSV_SIZE_BYTES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Le fichier CSV dépasse la taille maximale autorisée de 1 Mo.",
            )

        try:
            text = raw_bytes.decode("utf-8-sig")
        except UnicodeDecodeError as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Encodage UTF-8 invalide pour le fichier CSV.",
            ) from exc

        reader = csv.reader(io.StringIO(text), delimiter=";")
        rows = list(reader)
        if not rows or not any(cell.strip() for cell in rows[0]):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Le fichier CSV est vide ou ne contient pas d'en-tête.",
            )

        header_index: dict[str, int] = {}
        for idx, col_name in enumerate(rows[0]):
            normalized = col_name.strip().lower()
            if normalized and normalized not in header_index:
                header_index[normalized] = idx

        missing = [col for col in REQUIRED_CSV_HEADERS if col not in header_index]
        if missing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    "En-tête CSV invalide "
                    f"(colonnes manquantes : {', '.join(missing)}). "
                    "Format attendu : "
                    "enonce;choix1;choix2;choix3;choix4;bonne_reponse;difficulte"
                ),
            )

        existing_enonces = self.question_repo.get_enonces_for_quiz(quiz_id)
        accepted_items: list[
            tuple[str, QuestionDifficulte, QuestionSource, list[tuple[str, bool]]]
        ] = []
        rejets: list[dict[str, object]] = []
        total = 0

        for line_num, row in enumerate(rows[1:], start=2):
            if not any(cell.strip() for cell in row):
                continue

            total += 1
            row_by_name = {
                col_name: (row[col_idx] if col_idx < len(row) else "")
                for col_name, col_idx in header_index.items()
            }
            cleaned, raison = clean_csv_row(row_by_name, existing_enonces)
            if raison is not None or cleaned is None:
                rejets.append(
                    {"ligne": line_num, "raison": raison or "Ligne invalide."}
                )
                continue

            existing_enonces.add(cleaned.enonce.lower())
            accepted_items.append(
                (
                    cleaned.enonce,
                    cleaned.difficulte,
                    QuestionSource.CSV,
                    cleaned.choix,
                )
            )

        acceptees = 0
        if accepted_items:
            acceptees = self.question_repo.bulk_create_questions(
                quiz_id, accepted_items
            )

        self.rapport_repo.create(
            quiz_id=quiz_id,
            total=total,
            acceptees=acceptees,
            rejets=rejets,
        )
        return CsvImportResponse(
            total=total,
            acceptees=acceptees,
            rejets=[CsvRejetItem(**r) for r in rejets],
        )
