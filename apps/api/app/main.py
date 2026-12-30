"""FastAPI application entrypoint with security headers, error sanitization, and lifespan catalog seeding."""
from contextlib import asynccontextmanager
import logging
from typing import AsyncIterator

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import get_settings
from app.db.seed_curriculum import seed_initial_catalog
from app.db.session import Base, SessionLocal, engine
from app.routers import admin, ai_tutor_studio, assessments, auth, curriculum, documentary, lessons, media_video, parents

logger = logging.getLogger("edux.api")


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    if engine.url.get_backend_name() == "sqlite":
        Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_initial_catalog(db)
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="EduX Learning Platform API",
        version="1.0.0",
        docs_url="/api/docs" if settings.edux_env != "production" else None,
        redoc_url=None,
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "X-CSRF-Token", "Range"],
        expose_headers=["Content-Range", "Accept-Ranges", "Content-Length"],
    )

    @app.middleware("http")
    async def security_headers_middleware(request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "camera=(), geolocation=(), microphone=(self)"
        response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'"
        return response

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(_: Request, exc: RequestValidationError) -> JSONResponse:
        sanitized_errors = [
            {"field": ".".join(str(x) for x in err.get("loc", [])), "message": err.get("msg", "Invalid value")}
            for err in exc.errors()
        ]
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content={"detail": "Validation failed.", "errors": sanitized_errors},
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(_: Request, exc: Exception) -> JSONResponse:
        # Never expose stack traces, SQL errors, or internal paths to end users
        logger.exception("Unhandled backend error: %s", type(exc).__name__)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"detail": "An unexpected internal error occurred. Please try again."},
        )

    @app.get("/api/v1/health", tags=["system"])
    def health_check():
        return {"status": "healthy", "service": "edux-api", "version": "1.0.0"}

    app.include_router(auth.router)
    app.include_router(parents.router)
    app.include_router(curriculum.router)
    app.include_router(lessons.router)
    app.include_router(assessments.router)
    app.include_router(media_video.router)
    app.include_router(documentary.router)
    app.include_router(ai_tutor_studio.router)
    app.include_router(admin.router)

    return app


app = create_app()
