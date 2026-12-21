from fastapi.testclient import TestClient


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


def test_quiz_and_question_crud_with_ownership(client: TestClient) -> None:
    prof1_token = _register_and_login(client, "prof1@example.com", "ENSEIGNANT")
    prof2_token = _register_and_login(client, "prof2@example.com", "ENSEIGNANT")
    stud_token = _register_and_login(client, "stud@example.com", "ETUDIANT")

    prof1_headers = {"Authorization": f"Bearer {prof1_token}"}
    prof2_headers = {"Authorization": f"Bearer {prof2_token}"}
    stud_headers = {"Authorization": f"Bearer {stud_token}"}

    # Create draft quiz by prof1
    create_resp = client.post(
        "/quiz",
        json={
            "titre": "Quiz Algo",
            "duree_max_sec": 300,
            "pts_bonne": 2,
            "pts_mauvaise": 0.5,
            "nb_facile": 1,
            "nb_moyen": 1,
            "nb_difficile": 0,
            "publie": False,
        },
        headers=prof1_headers,
    )
    assert create_resp.status_code == 201
    quiz_id = create_resp.json()["id"]
    assert create_resp.json()["nb_questions"] == 0

    # Student cannot create quiz (403) and cannot see unpublished quiz
    assert (
        client.post(
            "/quiz",
            json={
                "titre": "Hack",
                "duree_max_sec": 60,
                "pts_bonne": 1,
                "pts_mauvaise": 0,
                "nb_facile": 1,
                "nb_moyen": 0,
                "nb_difficile": 0,
            },
            headers=stud_headers,
        ).status_code
        == 403
    )
    assert client.get("/quiz", headers=stud_headers).json() == []
    assert client.get(f"/quiz/{quiz_id}", headers=stud_headers).status_code == 403

    # Prof2 cannot access or modify prof1's quiz (403)
    assert client.get(f"/quiz/{quiz_id}", headers=prof2_headers).status_code == 403
    assert (
        client.patch(
            f"/quiz/{quiz_id}",
            json={"titre": "Hijack"},
            headers=prof2_headers,
        ).status_code
        == 403
    )
    assert client.delete(f"/quiz/{quiz_id}", headers=prof2_headers).status_code == 403

    # Add invalid question (< 2 choices or != 1 correct) -> 422
    bad_q = client.post(
        f"/quiz/{quiz_id}/questions",
        json={
            "enonce": "Question invalide ?",
            "difficulte": "FACILE",
            "choix": [{"texte": "Seul choix", "est_correct": True}],
        },
        headers=prof1_headers,
    )
    assert bad_q.status_code == 422

    bad_q2 = client.post(
        f"/quiz/{quiz_id}/questions",
        json={
            "enonce": "Deux bonnes réponses ?",
            "difficulte": "FACILE",
            "choix": [
                {"texte": "A", "est_correct": True},
                {"texte": "B", "est_correct": True},
            ],
        },
        headers=prof1_headers,
    )
    assert bad_q2.status_code == 422

    # Add valid question
    q_resp = client.post(
        f"/quiz/{quiz_id}/questions",
        json={
            "enonce": "Complexité recherche binaire ?",
            "difficulte": "FACILE",
            "choix": [
                {"texte": "O(log n)", "est_correct": True},
                {"texte": "O(n^2)", "est_correct": False},
            ],
        },
        headers=prof1_headers,
    )
    assert q_resp.status_code == 201
    q_id = q_resp.json()["id"]

    # List questions: teacher owner ok, student 403, prof2 403
    assert (
        len(client.get(f"/quiz/{quiz_id}/questions", headers=prof1_headers).json()) == 1
    )
    assert (
        client.get(f"/quiz/{quiz_id}/questions", headers=stud_headers).status_code
        == 403
    )
    assert (
        client.get(f"/quiz/{quiz_id}/questions", headers=prof2_headers).status_code
        == 403
    )

    # Publish quiz -> visible to student
    patch_resp = client.patch(
        f"/quiz/{quiz_id}",
        json={"publie": True},
        headers=prof1_headers,
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["nb_questions"] == 1
    assert len(client.get("/quiz", headers=stud_headers).json()) == 1

    # Delete question: prof2 403, prof1 204
    assert client.delete(f"/questions/{q_id}", headers=prof2_headers).status_code == 403
    assert client.delete(f"/questions/{q_id}", headers=prof1_headers).status_code == 204
    assert client.delete(f"/quiz/{quiz_id}", headers=prof1_headers).status_code == 204
    assert client.get(f"/quiz/{quiz_id}", headers=prof1_headers).status_code == 404
