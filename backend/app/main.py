from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.routes import auth, imports, quiz, tentatives

settings = get_settings()

app = FastAPI(
    title="QuizArena API",
    version="1.0.0",
    description="API backend de la plateforme d'évaluations chronométrées QuizArena.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["health"])
def health() -> dict[str, str]:
    return {"status": "ok"}


app.include_router(auth.router)
app.include_router(quiz.router)
app.include_router(tentatives.router)
app.include_router(imports.router)
