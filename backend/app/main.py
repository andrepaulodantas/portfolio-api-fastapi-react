"""Arca API entrypoint."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import Session, SQLModel

from app import __version__
from app.config import get_settings
from app.database import get_engine
from app.routers import auth, items, summary, tasks
from app.seed import seed_database


@asynccontextmanager
async def lifespan(_app: FastAPI):
    SQLModel.metadata.create_all(get_engine())
    if get_settings().seed_on_startup:
        with Session(get_engine()) as session:
            seed_database(session)
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="Arca API",
        version=__version__,
        description=(
            "Controle de estoque e tarefas de um laboratório.\n\n"
            "Laboratory inventory and task control.\n\n"
            "Autenticação por JWT Bearer. No Swagger, use Authorize com o "
            "usuário e a senha em `/api/auth/token`."
        ),
        lifespan=lifespan,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
    app.include_router(items.router, prefix="/api/items", tags=["items"])
    app.include_router(tasks.router, prefix="/api/tasks", tags=["tasks"])
    app.include_router(summary.router, prefix="/api", tags=["summary"])

    @app.get("/", tags=["health"])
    def root() -> dict[str, str]:
        return {"name": "Arca", "docs": "/docs", "health": "/api/health"}

    @app.get("/api/health", tags=["health"])
    def health() -> dict[str, str]:
        return {"status": "ok"}

    return app


app = create_app()
