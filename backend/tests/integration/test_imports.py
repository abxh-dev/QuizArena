import httpx
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.rapport_import import RapportImport
from app.models.user import User
from app.schemas.imports import OpenTdbImportRequest
from app.services.opentdb import OpenTdbService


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


def test_csv_import_endpoint_persists_report_and_reads_by_header(
    client: TestClient, db_session: Session
) -> None:
    prof_token = _register_and_login(client, "prof_csv@example.com", "ENSEIGNANT")
    headers = {"Authorization": f"Bearer {prof_token}"}

    quiz_id = client.post(
        "/quiz",
        json={
            "titre": "Quiz CSV",
            "duree_max_sec": 300,
            "pts_bonne": 1,
            "pts_mauvaise": 0,
            "nb_facile": 1,
            "nb_moyen": 0,
            "nb_difficile": 0,
        },
        headers=headers,
    ).json()["id"]

    # Reordered headers + UTF-8 BOM + dirty spacing + invalid lines
    csv_content = (
        "\ufeffdifficulte;bonne_reponse;enonce;choix1;choix2;choix3;choix4\n"
        "easy;2;  Capitale   de   la   France ?  ; Lyon ; Paris ; ; \n"
        "\n"
        "EXPERT;1;Mauvaise difficulté;A;B;;\n"
        "facile;1;Capitale de la France ?;Lyon;Paris;;\n"
    ).encode("utf-8")

    resp = client.post(
        f"/quiz/{quiz_id}/import/csv",
        files={"file": ("questions.csv", csv_content, "text/csv")},
        headers=headers,
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["total"] == 3
    assert data["acceptees"] == 1
    assert [r["ligne"] for r in data["rejets"]] == [4, 5]

    rapport = db_session.scalar(
        select(RapportImport).where(RapportImport.quiz_id == quiz_id)
    )
    assert rapport is not None
    assert rapport.total == 3
    assert rapport.acceptees == 1
    assert len(rapport.rejets) == 2

    questions = client.get(f"/quiz/{quiz_id}/questions", headers=headers).json()
    assert len(questions) == 1
    assert questions[0]["enonce"] == "Capitale de la France ?"
    assert questions[0]["source"] == "CSV"


def test_opentdb_import_unescapes_html_and_handles_503(
    client: TestClient, db_session: Session, monkeypatch
) -> None:
    prof_token = _register_and_login(client, "prof_tdb@example.com", "ENSEIGNANT")
    headers = {"Authorization": f"Bearer {prof_token}"}
    quiz_id = client.post(
        "/quiz",
        json={
            "titre": "Quiz OpenTDB",
            "duree_max_sec": 300,
            "pts_bonne": 1,
            "pts_mauvaise": 0,
            "nb_facile": 1,
            "nb_moyen": 0,
            "nb_difficile": 0,
        },
        headers=headers,
    ).json()["id"]

    # Mock transport returning valid OpenTDB response with HTML entities
    def success_handler(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "response_code": 0,
                "results": [
                    {
                        "difficulty": "easy",
                        "question": "What does &quot;CPU&quot; stand for &amp; do?",
                        "correct_answer": "Central Processing Unit",
                        "incorrect_answers": ["Control &lt;Unit&gt;", "Core Power"],
                    }
                ],
            },
        )

    teacher = db_session.scalar(
        select(User).where(User.email == "prof_tdb@example.com")
    )
    assert teacher is not None

    mock_http = httpx.Client(transport=httpx.MockTransport(success_handler))
    res = OpenTdbService(db_session, http_client=mock_http).import_questions(
        quiz_id,
        OpenTdbImportRequest(amount=1, difficulty="easy"),
        teacher,
    )
    assert res.acceptees == 1

    questions = client.get(f"/quiz/{quiz_id}/questions", headers=headers).json()
    assert len(questions) == 1
    assert questions[0]["enonce"] == 'What does "CPU" stand for & do?'
    assert questions[0]["source"] == "OPENTDB"
    assert any(c["texte"] == "Control <Unit>" for c in questions[0]["choix"])

    # Failure from OpenTDB -> HTTP 503 via route
    real_client = httpx.Client

    def failing_client_factory(*_args, **_kwargs):
        return real_client(
            transport=httpx.MockTransport(
                lambda _req: httpx.Response(500, json={"response_code": 5})
            )
        )

    monkeypatch.setattr(httpx, "Client", failing_client_factory)

    err_resp = client.post(
        f"/quiz/{quiz_id}/import/opentdb",
        json={"amount": 2, "difficulty": "easy"},
        headers=headers,
    )
    assert err_resp.status_code == 503
