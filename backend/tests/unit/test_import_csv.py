from app.models.enums import QuestionDifficulte
from app.services.import_csv import clean_csv_row


def test_clean_csv_row_accepts_and_normalizes_dirty_line() -> None:
    row = {
        "enonce": "  Quelle   est   la   capitale ?  ",
        "choix1": "  Paris  ",
        "choix2": " Lyon ",
        "choix3": "",
        "choix4": "  ",
        "bonne_reponse": " 1 ",
        "difficulte": "  EaSy ",
    }
    cleaned, reason = clean_csv_row(row, existing_enonces=set())
    assert reason is None
    assert cleaned is not None
    assert cleaned.enonce == "Quelle est la capitale ?"
    assert cleaned.difficulte == QuestionDifficulte.FACILE
    assert cleaned.choix == [("Paris", True), ("Lyon", False)]


def test_clean_csv_row_difficulty_aliases() -> None:
    for raw_diff, expected in [
        ("facile", QuestionDifficulte.FACILE),
        ("moyen", QuestionDifficulte.MOYEN),
        ("medium", QuestionDifficulte.MOYEN),
        ("difficile", QuestionDifficulte.DIFFICILE),
        ("HARD", QuestionDifficulte.DIFFICILE),
    ]:
        cleaned, reason = clean_csv_row(
            {
                "enonce": "Question",
                "choix1": "A",
                "choix2": "B",
                "bonne_reponse": "2",
                "difficulte": raw_diff,
            },
            existing_enonces=set(),
        )
        assert reason is None
        assert cleaned is not None
        assert cleaned.difficulte == expected


def test_clean_csv_row_rejects_invalid_cases() -> None:
    # 1. Empty enonce
    _, reason = clean_csv_row(
        {
            "enonce": "   ",
            "choix1": "A",
            "choix2": "B",
            "bonne_reponse": "1",
            "difficulte": "FACILE",
        },
        set(),
    )
    assert reason is not None and "Énoncé vide" in reason

    # 2. Fewer than 2 non-empty choices
    _, reason = clean_csv_row(
        {
            "enonce": "Q1",
            "choix1": "A",
            "choix2": "  ",
            "bonne_reponse": "1",
            "difficulte": "FACILE",
        },
        set(),
    )
    assert reason is not None and "2 choix" in reason

    # 3. Duplicate choices
    _, reason = clean_csv_row(
        {
            "enonce": "Q1",
            "choix1": "Paris",
            "choix2": "Paris",
            "bonne_reponse": "1",
            "difficulte": "FACILE",
        },
        set(),
    )
    assert reason is not None and "double" in reason

    # 4. Out-of-range or empty bonne_reponse
    _, reason = clean_csv_row(
        {
            "enonce": "Q1",
            "choix1": "A",
            "choix2": "B",
            "choix3": "",
            "bonne_reponse": "3",
            "difficulte": "FACILE",
        },
        set(),
    )
    assert reason is not None and "hors plage" in reason

    # 5. Unknown difficulty
    _, reason = clean_csv_row(
        {
            "enonce": "Q1",
            "choix1": "A",
            "choix2": "B",
            "bonne_reponse": "1",
            "difficulte": "EXPERT",
        },
        set(),
    )
    assert reason is not None and "Difficulté inconnue" in reason

    # 6. Duplicate enonce in quiz
    _, reason = clean_csv_row(
        {
            "enonce": "Question   deja   la",
            "choix1": "A",
            "choix2": "B",
            "bonne_reponse": "1",
            "difficulte": "FACILE",
        },
        {"question deja la"},
    )
    assert reason is not None and "Doublon" in reason
