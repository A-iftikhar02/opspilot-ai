from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import ticket_routes, document_routes, agent_routes, dashboard_routes, automation_log_routes, auth_routes, voice_routes
from app.core.config import settings
from app.core.exceptions import AppException
from app.schemas.responses import APIErrorResponse
from app.utils.logger import logger

def get_application() -> FastAPI:
    _app = FastAPI(
        title=settings.PROJECT_NAME,
        description=settings.PROJECT_DESCRIPTION,
        version=settings.VERSION,
        openapi_url="/openapi.json",
        docs_url="/docs",
        redoc_url="/redoc",
    )

    _app.add_middleware(
        CORSMiddleware,
        allow_origins=[
            "http://localhost:3000",
            "http://127.0.0.1:3000",
            "http://localhost:8000",
            "http://127.0.0.1:8000",
        ],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    _app.include_router(ticket_routes.router, prefix=settings.API_STR)
    _app.include_router(document_routes.router, prefix=settings.API_STR)
    _app.include_router(agent_routes.router, prefix=f"{settings.API_STR}/agent", tags=["agent"])
    _app.include_router(dashboard_routes.router, prefix=settings.API_STR)
    _app.include_router(automation_log_routes.router, prefix=settings.API_STR)
    _app.include_router(auth_routes.router, prefix=settings.API_STR)
    _app.include_router(voice_routes.router, prefix=f"{settings.API_STR}/voice", tags=["voice"])

    @_app.exception_handler(AppException)
    async def app_exception_handler(request: Request, exc: AppException):
        return JSONResponse(
            status_code=exc.status_code,
            content=APIErrorResponse(
                status="error",
                message=exc.message,
                code=exc.code,
                details=exc.details
            ).model_dump()
        )

    @_app.exception_handler(RequestValidationError)
    async def validation_exception_handler(request: Request, exc: RequestValidationError):
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content=APIErrorResponse(
                status="error",
                message="Validation error",
                code="VALIDATION_ERROR",
                details=exc.errors()
            ).model_dump()
        )

    @_app.exception_handler(Exception)
    async def generic_exception_handler(request: Request, exc: Exception):
        logger.error(f"Unhandled exception: {str(exc)}", exc_info=True)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content=APIErrorResponse(
                status="error",
                message="Internal server error",
                code="INTERNAL_SERVER_ERROR"
            ).model_dump()
        )

    @_app.get("/health", tags=["operational"])
    def health_check():
        """Operational health check endpoint for monitoring."""
        return {
            "status": "online",
            "app": settings.PROJECT_NAME,
            "version": settings.VERSION,
            "environment": settings.ENVIRONMENT
        }

    @_app.get("/", tags=["operational"])
    def root_endpoint():
        """Root endpoint provides entry points for API discoverability."""
        return {
            "message": f"Welcome to {settings.PROJECT_NAME} API",
            "docs": f"{settings.API_STR}/docs",
            "health": "/health"
        }

    return _app

app = get_application()

@app.on_event("startup")
async def startup_event():
    logger.info("Starting up OpsPilot AI Backend...")

@app.on_event("shutdown")
async def shutdown_event():
    logger.info("Shutting down OpsPilot AI Backend...")
