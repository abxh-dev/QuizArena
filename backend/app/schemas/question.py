from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.models.enums import QuestionDifficulte, QuestionSource


class ChoixCreate(BaseModel):
    texte: str = Field(..., min_length=1)
    est_correct: bool = False

    @field_validator("texte")
    @classmethod
    def clean_texte(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Le texte du choix ne peut pas être vide.")
        return cleaned


class ChoixEnseignantResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    texte: str
    est_correct: bool


class ChoixPublicResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    texte: str


class QuestionCreate(BaseModel):
    enonce: str = Field(..., min_length=1)
    difficulte: QuestionDifficulte
    choix: list[ChoixCreate]

    @field_validator("enonce")
    @classmethod
    def clean_enonce(cls, value: str) -> str:
        cleaned = " ".join(value.split())
        if not cleaned:
            raise ValueError("L'énoncé de la question ne peut pas être vide.")
        return cleaned

    @model_validator(mode="after")
    def validate_choix(self) -> "QuestionCreate":
        if len(self.choix) < 2:
            raise ValueError("Une question doit contenir au moins 2 choix.")
        correct_count = sum(1 for c in self.choix if c.est_correct)
        if correct_count != 1:
            raise ValueError("Une question doit avoir exactement 1 bonne réponse.")
        return self


class QuestionEnseignantResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    enonce: str
    difficulte: QuestionDifficulte
    source: QuestionSource
    choix: list[ChoixEnseignantResponse]


class QuestionPublicResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    enonce: str
    choix: list[ChoixPublicResponse]
