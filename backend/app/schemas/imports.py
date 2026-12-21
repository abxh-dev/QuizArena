from pydantic import BaseModel, Field, field_validator


class CsvRejetItem(BaseModel):
    ligne: int
    raison: str


class CsvImportResponse(BaseModel):
    total: int
    acceptees: int
    rejets: list[CsvRejetItem]


class OpenTdbImportRequest(BaseModel):
    amount: int = Field(..., ge=1, le=50)
    difficulty: str | None = None

    @field_validator("difficulty")
    @classmethod
    def validate_difficulty(cls, value: str | None) -> str | None:
        if value is None or not value.strip():
            return None
        normalized = value.strip().lower()
        mapping = {
            "easy": "easy",
            "facile": "easy",
            "medium": "medium",
            "moyen": "medium",
            "hard": "hard",
            "difficile": "hard",
        }
        if normalized not in mapping:
            raise ValueError(
                "Difficulté invalide "
                "(attendu : easy/facile, medium/moyen, hard/difficile)."
            )
        return mapping[normalized]


class OpenTdbImportResponse(BaseModel):
    acceptees: int
