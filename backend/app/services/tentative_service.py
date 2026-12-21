import random
from datetime import datetime, timezone
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.enums import TentativeStatut, UserRole
from app.models.reponse import Reponse
from app.models.tentative import Tentative
from app.models.user import User
from app.repositories.quiz_repository import QuizRepository
from app.repositories.tentative_repository import TentativeRepository
from app.schemas.question import ChoixPublicResponse, QuestionPublicResponse
from app.schemas.tentative import (
    LeaderboardEntryResponse,
    SubmitTentativeRequest,
    SubmitTentativeResponse,
    TentativeDetailItem,
    TentativeEnCoursResponse,
    TentativeTermineeResponse,
)
from app.services.chrono import compute_deadline, is_submission_expired
from app.services.scoring import compute_score
from app.services.tirage import InsufficientQuestionsError, draw_questions


class TentativeService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.quiz_repo = QuizRepository(db)
        self.tentative_repo = TentativeRepository(db)

    @staticmethod
    def _build_public_questions(tentative: Tentative) -> list[QuestionPublicResponse]:
        ordered_links = sorted(
            tentative.tentative_questions,
            key=lambda tq: tq.ordre,
        )
        return [
            QuestionPublicResponse(
                id=link.question.id,
                enonce=link.question.enonce,
                choix=[
                    ChoixPublicResponse(id=c.id, texte=c.texte)
                    for c in link.question.choix
                ],
            )
            for link in ordered_links
        ]

    def start_attempt(
        self,
        quiz_id: int,
        student: User,
        rng: random.Random | None = None,
    ) -> TentativeEnCoursResponse:
        quiz = self.quiz_repo.get_with_questions(quiz_id)
        if quiz is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Quiz introuvable.",
            )
        if not quiz.publie:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Ce quiz n'est pas publié.",
            )

        existing = self.tentative_repo.get_active_for_student_quiz(student.id, quiz_id)
        if existing is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Vous avez déjà une tentative en cours pour ce quiz.",
            )

        try:
            drawn = draw_questions(
                quiz.questions,
                nb_facile=quiz.nb_facile,
                nb_moyen=quiz.nb_moyen,
                nb_difficile=quiz.nb_difficile,
                rng=rng,
            )
        except InsufficientQuestionsError as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=str(exc),
            ) from exc

        started_at = datetime.now(timezone.utc)
        tentative = Tentative(
            quiz_id=quiz.id,
            etudiant_id=student.id,
            started_at=started_at,
            statut=TentativeStatut.EN_COURS,
        )

        try:
            created = self.tentative_repo.create_with_questions(
                tentative,
                [q.id for q in drawn],
            )
        except IntegrityError as exc:
            self.db.rollback()
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Vous avez déjà une tentative en cours pour ce quiz.",
            ) from exc

        deadline = compute_deadline(created.started_at, quiz.duree_max_sec)
        return TentativeEnCoursResponse(
            tentative_id=created.id,
            deadline=deadline,
            questions=self._build_public_questions(created),
        )

    def get_attempt(
        self, tentative_id: int, current_user: User
    ) -> TentativeEnCoursResponse | TentativeTermineeResponse:
        tentative = self.tentative_repo.get_by_id_full(tentative_id)
        if tentative is None or tentative.etudiant_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Tentative introuvable.",
            )

        if tentative.statut == TentativeStatut.EN_COURS:
            deadline = compute_deadline(
                tentative.started_at, tentative.quiz.duree_max_sec
            )
            return TentativeEnCoursResponse(
                tentative_id=tentative.id,
                deadline=deadline,
                questions=self._build_public_questions(tentative),
            )

        reponses_by_qid = {r.question_id: r for r in tentative.reponses}
        ordered_links = sorted(
            tentative.tentative_questions,
            key=lambda tq: tq.ordre,
        )
        details: list[TentativeDetailItem] = []
        for link in ordered_links:
            question = link.question
            rep = reponses_by_qid.get(question.id)
            correct_choice = next((c for c in question.choix if c.est_correct), None)
            choix_donne = rep.choix.texte if rep and rep.choix else None
            details.append(
                TentativeDetailItem(
                    question_id=question.id,
                    enonce=question.enonce,
                    choix_donne=choix_donne,
                    bonne_reponse=correct_choice.texte if correct_choice else "",
                    est_correcte=bool(rep.est_correcte) if rep else False,
                )
            )

        return TentativeTermineeResponse(
            id=tentative.id,
            statut=tentative.statut,
            score=tentative.score if tentative.score is not None else Decimal("0.00"),
            details=details,
        )

    def submit_attempt(
        self,
        tentative_id: int,
        payload: SubmitTentativeRequest,
        student: User,
        now: datetime | None = None,
    ) -> SubmitTentativeResponse:
        tentative = self.tentative_repo.get_by_id_for_update(tentative_id)
        if tentative is None or tentative.etudiant_id != student.id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Tentative introuvable.",
            )

        if tentative.statut != TentativeStatut.EN_COURS:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Cette tentative est déjà clôturée.",
            )

        ordered_links = sorted(
            tentative.tentative_questions,
            key=lambda tq: tq.ordre,
        )
        questions_by_id = {link.question_id: link.question for link in ordered_links}

        for qid in payload.reponses:
            if qid not in questions_by_id:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=f"Question {qid} non distribuée dans cette tentative.",
                )

        submission_time = now if now is not None else datetime.now(timezone.utc)
        expired = is_submission_expired(
            tentative.started_at,
            tentative.quiz.duree_max_sec,
            now=submission_time,
        )

        reponse_rows: list[Reponse] = []
        outcomes: list[bool | None] = []

        for link in ordered_links:
            question = link.question
            choice_by_id = {c.id: c for c in question.choix}
            correct_choice = next((c for c in question.choix if c.est_correct), None)

            selected_choice_id = payload.reponses.get(question.id)
            if (
                selected_choice_id is not None
                and selected_choice_id not in choice_by_id
            ):
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=(
                        f"Choix {selected_choice_id} invalide "
                        f"pour la question {question.id}."
                    ),
                )

            if selected_choice_id is None:
                is_correct: bool | None = None
            else:
                is_correct = (
                    correct_choice is not None
                    and selected_choice_id == correct_choice.id
                )

            outcomes.append(is_correct)
            reponse_rows.append(
                Reponse(
                    tentative_id=tentative.id,
                    question_id=question.id,
                    choix_id=selected_choice_id,
                    est_correcte=is_correct,
                )
            )

        tentative.submitted_at = submission_time
        if expired:
            tentative.statut = TentativeStatut.EXPIREE
            tentative.score = Decimal("0.00")
        else:
            tentative.statut = TentativeStatut.CORRIGEE
            tentative.score = compute_score(
                outcomes,
                tentative.quiz.pts_bonne,
                tentative.quiz.pts_mauvaise,
            )

        self.tentative_repo.save_submission(tentative, reponse_rows)
        return SubmitTentativeResponse(
            statut=tentative.statut,
            score=tentative.score,
        )

    def get_leaderboard(
        self, quiz_id: int, current_user: User
    ) -> list[LeaderboardEntryResponse]:
        quiz = self.quiz_repo.get_by_id(quiz_id)
        if quiz is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Quiz introuvable.",
            )
        if current_user.role == UserRole.ENSEIGNANT:
            if quiz.enseignant_id != current_user.id:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Vous n'êtes pas propriétaire de ce quiz.",
                )
        elif not quiz.publie:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Ce quiz n'est pas publié.",
            )

        corrected = self.tentative_repo.list_corrected_for_leaderboard(quiz_id)
        best_by_student: dict[int, Tentative] = {}
        for attempt in corrected:
            if attempt.etudiant_id not in best_by_student:
                best_by_student[attempt.etudiant_id] = attempt

        ranked = sorted(
            best_by_student.values(),
            key=lambda t: (
                -(t.score if t.score is not None else Decimal("0.00")),
                t.submitted_at,
            ),
        )
        return [
            LeaderboardEntryResponse(
                rang=idx,
                etudiant=attempt.etudiant.email,
                score=attempt.score if attempt.score is not None else Decimal("0.00"),
                submitted_at=attempt.submitted_at,
            )
            for idx, attempt in enumerate(ranked, start=1)
            if attempt.submitted_at is not None
        ]
