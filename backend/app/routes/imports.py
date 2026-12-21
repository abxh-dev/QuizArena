from fastapi import APIRouter, Depends, File, UploadFile, status
from sqlalchemy.orm import Session

from app.core.deps import get_db, require_role
from app.models.enums import UserRole
from app.models.user import User
from app.schemas.imports import (
    CsvImportResponse,
    OpenTdbImportRequest,
    OpenTdbImportResponse,
)
from app.services.import_csv import ImportCsvService
from app.services.opentdb import OpenTdbService

router = APIRouter(tags=["imports"])

require_teacher = require_role(UserRole.ENSEIGNANT)


@router.post("/quiz/{quiz_id}/import/csv", response_model=CsvImportResponse)
async def import_csv(
    quiz_id: int,
    file: UploadFile = File(...),
    teacher: User = Depends(require_teacher),
    db: Session = Depends(get_db),
) -> CsvImportResponse:
    content = await file.read()
    return ImportCsvService(db).import_csv(quiz_id, content, teacher)


@router.post(
    "/quiz/{quiz_id}/import/opentdb",
    response_model=OpenTdbImportResponse,
    status_code=status.HTTP_200_OK,
)
def import_opentdb(
    quiz_id: int,
    payload: OpenTdbImportRequest,
    teacher: User = Depends(require_teacher),
    db: Session = Depends(get_db),
) -> OpenTdbImportResponse:
    return OpenTdbService(db).import_questions(quiz_id, payload, teacher)
