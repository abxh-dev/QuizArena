from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.tentative import Tentative
from seed import seed_database


def _register_and_login(client: TestClient, email: str, role: str) -> str:
    client.post(
        "/auth/register",
        json={"email": email, "password": "Password123", "role": role},
    )
    resp = client.post(
        "/auth/login",
        json={"email": email, "password": "Password123"},
    )
    return resp.json()["access_token"]


def _create_published_quiz_with_questions(
    client: TestClient, teacher_headers: dict[str, str], duree_max_sec: int = 60
) -> tuple[int, dict[int, tuple[int, int]]]:
    quiz_resp = client.post(
        "/quiz",
        json={
            "titre": "Quiz Chrono Test",
            "duree_max_sec": duree_max_sec,
            "pts_bonne": 2,
            "pts_mauvaise": 0.5,
            "nb_facile": 1,
            "nb_moyen": 1,
            "nb_difficile": 0,
            "publie": True,
        },
        headers=teacher_headers,
    )
    assert quiz_resp.status_code == 201
    quiz_id = quiz_resp.json()["id"]

    answer_key: dict[int, tuple[int, int]] = {}
    for diff, enonce in [("FACILE", "Q Facile"), ("MOYEN", "Q Moyenne")]:
        q_resp = client.post(
            f"/quiz/{quiz_id}/questions",
            json={
                "enonce": enonce,
                "difficulte": diff,
                "choix": [
                    {"texte": "Bonne réponse", "est_correct": True},
                    {"texte": "Mauvaise réponse", "est_correct": False},
                ],
            },
            headers=teacher_headers,
        )
        assert q_resp.status_code == 201
        q_data = q_resp.json()
        correct_id = next(c["id"] for c in q_data["choix"] if c["est_correct"])
        wrong_id = next(c["id"] for c in q_data["choix"] if not c["est_correct"])
        answer_key[q_data["id"]] = (correct_id, wrong_id)

    return quiz_id, answer_key


def test_start_attempt_never_exposes_est_correct_and_scores_properly(
    client: TestClient,
) -> None:
    prof_token = _register_and_login(client, "prof_t1@example.com", "ENSEIGNANT")
    stud_token = _register_and_login(client, "stud_t1@example.com", "ETUDIANT")
    prof_headers = {"Authorization": f"Bearer {prof_token}"}
    stud_headers = {"Authorization": f"Bearer {stud_token}"}

    quiz_id, answer_key = _create_published_quiz_with_questions(client, prof_headers)

    start_resp = client.post(f"/quiz/{quiz_id}/tentatives", headers=stud_headers)
    assert start_resp.status_code == 201
    assert "est_correct" not in start_resp.text

    payload = start_resp.json()
    tentative_id = payload["tentative_id"]
    assert "deadline" in payload
    assert len(payload["questions"]) == 2

    # Concurrent second attempt -> 409
    dup_resp = client.post(f"/quiz/{quiz_id}/tentatives", headers=stud_headers)
    assert dup_resp.status_code == 409

    # GET in-progress attempt also never exposes est_correct
    get_resp = client.get(f"/tentatives/{tentative_id}", headers=stud_headers)
    assert get_resp.status_code == 200
    assert "est_correct" not in get_resp.text

    # Submit with undistributed question id -> 422
    bad_submit = client.post(
        f"/tentatives/{tentative_id}/soumettre",
        json={"reponses": {"999999": None}},
        headers=stud_headers,
    )
    assert bad_submit.status_code == 422

    # Submit 1 right, 1 wrong -> 2 - 0.5 = 1.5
    qids = [q["id"] for q in payload["questions"]]
    reponses = {
        str(qids[0]): answer_key[qids[0]][0],
        str(qids[1]): answer_key[qids[1]][1],
    }
    submit_resp = client.post(
        f"/tentatives/{tentative_id}/soumettre",
        json={"reponses": reponses},
        headers=stud_headers,
    )
    assert submit_resp.status_code == 200
    assert submit_resp.json() == {"statut": "CORRIGEE", "score": 1.5}

    # Detailed result & leaderboard
    detail_resp = client.get(f"/tentatives/{tentative_id}", headers=stud_headers)
    assert detail_resp.status_code == 200
    detail_data = detail_resp.json()
    assert detail_data["statut"] == "CORRIGEE"
    assert detail_data["score"] == 1.5
    assert len(detail_data["details"]) == 2
    assert detail_data["details"][0]["est_correcte"] is True
    assert detail_data["details"][1]["est_correcte"] is False

    lb_resp = client.get(f"/quiz/{quiz_id}/leaderboard", headers=stud_headers)
    assert lb_resp.status_code == 200
    lb = lb_resp.json()
    assert len(lb) == 1
    assert lb[0]["rang"] == 1
    assert lb[0]["etudiant"] == "stud_t1@example.com"
    assert lb[0]["score"] == 1.5


def test_expired_submission_returns_expiree_zero_and_second_submit_409(
    client: TestClient, db_session: Session
) -> None:
    prof_token = _register_and_login(client, "prof_exp@example.com", "ENSEIGNANT")
    stud_token = _register_and_login(client, "stud_exp@example.com", "ETUDIANT")
    prof_headers = {"Authorization": f"Bearer {prof_token}"}
    stud_headers = {"Authorization": f"Bearer {stud_token}"}

    quiz_id, answer_key = _create_published_quiz_with_questions(
        client, prof_headers, duree_max_sec=30
    )

    start_resp = client.post(f"/quiz/{quiz_id}/tentatives", headers=stud_headers)
    assert start_resp.status_code == 201
    tentative_id = start_resp.json()["tentative_id"]
    questions = start_resp.json()["questions"]

    # Force started_at far in the past (beyond duree_max_sec + 10s network margin)
    tentative = db_session.scalar(select(Tentative).where(Tentative.id == tentative_id))
    assert tentative is not None
    tentative.started_at = datetime.now(timezone.utc) - timedelta(seconds=120)
    db_session.commit()

    reponses = {str(q["id"]): answer_key[q["id"]][0] for q in questions}
    submit_resp = client.post(
        f"/tentatives/{tentative_id}/soumettre",
        json={"reponses": reponses},
        headers=stud_headers,
    )
    assert submit_resp.status_code == 200
    assert submit_resp.json() == {"statut": "EXPIREE", "score": 0}

    # Second submission -> 409
    second_resp = client.post(
        f"/tentatives/{tentative_id}/soumettre",
        json={"reponses": reponses},
        headers=stud_headers,
    )
    assert second_resp.status_code == 409


def test_student_cannot_read_other_student_attempt_or_call_teacher_routes(
    client: TestClient,
) -> None:
    prof_token = _register_and_login(client, "prof_rbac@example.com", "ENSEIGNANT")
    stud1_token = _register_and_login(client, "stud1_rbac@example.com", "ETUDIANT")
    stud2_token = _register_and_login(client, "stud2_rbac@example.com", "ETUDIANT")

    prof_headers = {"Authorization": f"Bearer {prof_token}"}
    stud1_headers = {"Authorization": f"Bearer {stud1_token}"}
    stud2_headers = {"Authorization": f"Bearer {stud2_token}"}

    quiz_id, _ = _create_published_quiz_with_questions(client, prof_headers)
    start_resp = client.post(f"/quiz/{quiz_id}/tentatives", headers=stud1_headers)
    assert start_resp.status_code == 201
    tentative_id = start_resp.json()["tentative_id"]

    # Student 2 cannot read Student 1's attempt (404)
    other_get = client.get(f"/tentatives/{tentative_id}", headers=stud2_headers)
    assert other_get.status_code == 404

    # Student cannot call teacher routes (403)
    assert (
        client.get(f"/quiz/{quiz_id}/questions", headers=stud1_headers).status_code
        == 403
    )
    assert (
        client.post(
            f"/quiz/{quiz_id}/questions",
            json={
                "enonce": "Forbidden",
                "difficulte": "FACILE",
                "choix": [
                    {"texte": "A", "est_correct": True},
                    {"texte": "B", "est_correct": False},
                ],
            },
            headers=stud1_headers,
        ).status_code
        == 403
    )
    assert (
        client.post(
            f"/quiz/{quiz_id}/import/opentdb",
            json={"amount": 1},
            headers=stud1_headers,
        ).status_code
        == 403
    )


def test_seed_is_idempotent(client: TestClient, db_session: Session) -> None:
    seed_database(db_session)
    seed_database(db_session)

    login_resp = client.post(
        "/auth/login",
        json={"email": "etudiant@quizarena.fr", "password": "Password123"},
    )
    assert login_resp.status_code == 200
    headers = {"Authorization": f"Bearer {login_resp.json()['access_token']}"}

    quizzes = client.get("/quiz", headers=headers).json()
    assert len(quizzes) == 1
    assert quizzes[0]["nb_questions"] == 15

    lb = client.get(f"/quiz/{quizzes[0]['id']}/leaderboard", headers=headers).json()
    assert len(lb) == 2
    assert lb[0]["etudiant"] == "etudiant@quizarena.fr"
    assert lb[0]["score"] == 10
    assert lb[1]["etudiant"] == "etudiant2@quizarena.fr"
    assert lb[1]["score"] == 7.5
