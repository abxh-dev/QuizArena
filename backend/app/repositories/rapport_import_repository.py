from typing import Any

from sqlalchemy.orm import Session

from app.models.rapport_import import RapportImport


class RapportImportRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def create(
        self,
        quiz_id: int,
        total: int,
        acceptees: int,
        rejets: list[dict[str, Any]],
    ) -> RapportImport:
        rapport = RapportImport(
            quiz_id=quiz_id,
            total=total,
            acceptees=acceptees,
            rejets=rejets,
        )
        self.db.add(rapport)
        self.db.commit()
        self.db.refresh(rapport)
        return rapport
