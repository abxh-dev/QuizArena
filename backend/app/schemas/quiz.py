from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.schemas.common import JsonDecimal


class QuizCreate(BaseModel):
    titre: str = Field(..., min_length=1, max_length=255)
    duree_max_sec: int = Field(..., gt=0)
    pts_bonne: Decimal = Field(..., gt=Decimal("0"))
    pts_mauvaise: Decimal = Field(..., ge=Decimal("0"))
    nb_facile: int = Field(..., ge=0)
    nb_moyen: int = Field(..., ge=0)
    nb_difficile: int = Field(..., ge=0)
    publie: bool = False

    @field_validator("titre")
    @classmethod
    def clean_titre(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Le titre du quiz ne peut pas être vide.")
        return cleaned

    @model_validator(mode="after")
    def check_total_questions(self) -> "QuizCreate":
        if self.nb_facile + self.nb_moyen + self.nb_difficile < 1:
            raise ValueError("Le quiz doit comporter au moins 1 question à tirer.")
        return self


class QuizUpdate(BaseModel):
    titre: str | None = Field(default=None, min_length=1, max_length=255)
    duree_max_sec: int | None = Field(default=None, gt=0)
    pts_bonne: Decimal | None = Field(default=None, gt=Decimal("0"))
    pts_mauvaise: Decimal | None = Field(default=None, ge=Decimal("0"))
    nb_facile: int | None = Field(default=None, ge=0)
    nb_moyen: int | None = Field(default=None, ge=0)
    nb_difficile: int | None = Field(default=None, ge=0)
    publie: bool | None = None

    @field_validator("titre")
    @classmethod
    def clean_titre(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Le titre du quiz ne peut pas être vide.")
        return cleaned


class QuizResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    titre: str
    duree_max_sec: int
    pts_bonne: JsonDecimal
    pts_mauvaise: JsonDecimal
    nb_facile: int
    nb_moyen: int
    nb_difficile: int
    publie: bool
    nb_questions: int = 0
