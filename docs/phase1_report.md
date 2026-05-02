# Phase 1: OpsPilot AI Backend Foundation Report

## Project Overview

OpsPilot AI is designed to be an intelligent operations assistant capable of handling user queries, automating workflows, and leveraging RAG-based knowledge. This phase establishes a stable, production-ready backend foundation using a modular, service-based architecture.

## Architecture Explanation

The project follows a modular and layered architecture, ensuring scalability as the platform grows to include complex AI components like LangGraph and specialized RAG pipelines.

### Database Migrations (`alembic/`)
Starting from Phase 1.1, we've integrated **Alembic** to handle schema evolution. While `init_db.py` can create a database from scratch, Alembic provides:
- **Change Tracking**: Each schema change is versioned in a migration file.
- **Upgrades & Downgrades**: Safely apply or revert changes without data loss.
- **Production Safety**: Standard practice for evolving databases without rebuilding them.
- **Autogeneration**: Automatically detects model changes by comparing them to the current database state.

The connection string for Alembic is dynamically sourced from the application's `.env` config file via `app/core/config.py`.

### Schema Layer (`app/schemas`)
**Pydantic v2** is used for data validation and serialization. By separating database models from API schemas, we achieve:
- **Strict request validation**: Prevents invalid data from entering the system.
- **Controlled responses**: Avoids accidental exposure of internal fields (e.g., hashed passwords or internal metadata).

### Service Layer (`app/services`)
This is the core of the application’s business logic. By moving logic out of the route handlers:
- **Testability**: Services can be unit-tested without an HTTP client.
- **Reusability**: Different routes or background tasks can call the same logic.
- **Maintainability**: The entry points (API endpoints) remain thin and readable.

### API Layer (`app/api/routes`)
FastAPI routers organize endpoints by resource (e.g., `/tickets`). These handlers are responsible only for:
- Mapping incoming types.
- Calling the appropriate service layer functions.
- Generating HTTP exceptions based on service outcomes.

## Technical Decisions

### Why FastAPI?
- **High Performance**: Built on top of Starlette and Pydantic, making it one of the fastest Python frameworks.
- **Developer Productivity**: Native type hints, automatic documentation (OpenAPI/Swagger), and excellent async support.
- **Validation**: Pydantic integration simplifies input/output validation significantly.

### Why PostgreSQL?
- **Reliability & Consistency**: Industry standard for transactional integrity.
- **Advanced Features**: JSONB support (critical for future AI-metadata storage) and robust ecosystem for search/vector extensions (like pgvector).

### Why Service Layer?
Separating logic from routes is a hallmark of professional software engineering. It ensures that the system doesn't become a "Big Ball of Mud" as features like voice processing or RAG pipelines are added.

## Folder Structure Summary

```text
app/
  core/    - Exceptions and metadata settings
  db/      - Session management and base definitions
  models/  - Database entities
  schemas/ - Pydantic models for validation and responses
  services/- Business logic (Ticket CRUD)
  api/     - Endpoint definitions
  utils/   - Common utilities (e.g., logger)
tests/     - Automated test suite (Pytest)
```

## Operational Readiness & Health Checks

### Purpose of Health Checks
The `/health` endpoint is a dedicated, lightweight path for monitoring tools (like Docker, Kubernetes, or uptime monitors) to verify that the application is running and responsive.

### Operational Usefulness
- **Uptime Monitoring**: Provides a simple "online" status confirmable by external services.
- **Environment Context**: Returns `version` and `environment` (e.g., dev, prod), helping operators verify that the correct deployment is live.
- **Metadata Discovery**: The root endpoint `/` provides a quick overview of the application name, version, and the location of the interactive API documentation.

- Avoid hardcoded project details in the main application logic.

### Root Endpoint & API Discoverability
The root endpoint (`GET /`) now serves as a discovery entry point. 
- **Purpose**: It provides a welcoming landing page for anyone accessing the base URL.
- **Discoverability**: By including direct links to `/docs` and `/health`, it guides developers and automated scripts to essential service resources without requiring prior knowledge of the internal URL structure.

## API Consistency & Error Handling

### Why consistent responses matter
Predictable API responses allow frontend developers and integration services to write cleaner, more reusable code. By standardizing the response shape, we reduce the complexity of handling different data formats and error conditions.

### Standard Response Structure
All API endpoints now return a unified object:
- **Success Case**:
    - `status`: "success"
    - `message`: (Optional) Helpful description of the action.
    - `data`: The requested resource or collection.
- **Error Case**:
    - `status`: "error"
    - `message`: Human-readable error message.
    - `code`: (Optional) Machine-readable error code (e.g., "VALIDATION_ERROR").
    - `details`: (Optional) Additional error context (e.g., specific field validation failures).

### Custom Exception Utilities
We've implemented a centralized exception handling layer in `app/core/exceptions.py`. Custom exceptions like `NotFoundException` are now raised in the service layer and automatically caught by FastAPI middleware to return a formatted `404` error response. This keeps our routes thin and focuses logic on the business requirements.

## Polished Ticket Module & AI Readiness

### Improved Ticket Entity
We've enhanced the core `Ticket` model to transition from a basic CRUD example to a production-ready module:
- **`user_email`**: Identifies the requester, enabling future integration with user profiles and CRM systems.
- **`priority`** (LOW, MEDIUM, HIGH): Provides a standardized field for AI or manual classification, essential for SLA management.
- **`status`** (OPEN, IN_PROGRESS, CLOSED): Added "IN_PROGRESS" to better reflect real-world operational workflows.
- **`resolution_note`**: A dedicated field to document the outcome of a ticket, perfect for training future RAG models on historical resolutions.

### Why these changes help future phases?
By establishing these fields early, we ensure that the database schema is ready for AI agents that will eventually perform automated triage (setting priority) and provide suggested resolutions (populating notes).

### Intentionally Deferred
- **Multiple Messages/Comments**: Currently, a ticket has a single `user_query`. Full threaded conversations are deferred to Phase 2 to keep the Phase 1 foundation simple and focused.
- **Attachment Support**: File handling and image processing for tickets will be added during the AI-vision integration phase.

## Automated Testing

### Why tests were added?
Foundational testing ensures that the core ticket management logic remains stable as we add more complex AI/RAG features. It prevents regressions and provides confidence during refactoring.

### What is covered?
- **Health Check**: Ensures the API is up and responsive.
- **Ticket CRUD**:
    - `POST /api/v1/tickets/`: Create a ticket.
    - `GET /api/v1/tickets/`: List all tickets.
    - `GET /api/v1/tickets/{id}`: Fetch a single ticket by ID.
    - `PATCH /api/v1/tickets/{id}`: Update ticket status.
- **Error Handling**:
    - `404 Not Found` for non-existent ticket IDs.
    - `422 Unprocessable Entity` for invalid status values (Enum validation).

### Test Database Strategy
We use an **in-memory SQLite database** for all tests. This strategy ensures:
- **Isolation**: Each test run starts with a fresh, empty database.
- **Speed**: No disk I/O, making tests extremely fast.
- **Portability**: No need for a separate PostgreSQL instance for running tests in CI or locally.
- **Dependency Overrides**: FastAPI's `dependency_overrides` feature is used to inject the testing session into the application at runtime.

### How to run tests
1. Ensure your virtual environment is active.
2. Install test dependencies: `pip install -r requirements.txt`.
3. Run `pytest` from the root directory.

## Next Steps

1. **Database Migrations**: Integrated Alembic for schema evolution.
2. **Automated Testing**: Foundational test suite with Pytest and TestClient.
3. **API Standardization**: Consistent response shapes and semantic error handling.
4. **Operational Health**: Dedicated `/health` and discovery root (`/`) endpoints.
5. **Production-Ready Tickets**: Enhanced model with priority, status, and metadata.
6. **Authentication**: Add JWT-based auth layer.
7. **AI Integration Prep**: Setup placeholder services for RAG knowledge retrieval.

### Common Migration Commands:
- `python -m alembic revision --autogenerate -m "description"`: Create migration file.
- `python -m alembic upgrade head`: Apply all migrations.
- `python -m alembic current`: View current DB version.
