# Master · Data Model Studio

Master is a company-oriented data modeling application. Users browse a metadata catalogue, compose table definitions, review field and relationship recommendations, and save table designs. The backend persists designs in PostgreSQL and creates a corresponding physical table for each saved design.

## Project layout

- `frontend/` — React, TypeScript, and Vite application, organized into reusable components.
- `backend/` — FastAPI service, catalogue and recommendation logic, and PostgreSQL persistence.
- `.devcontainer/` — browser-based development workspace configuration.

## Run in a browser-based workspace

Open this repository in a cloud development workspace that supports Dev Containers. The workspace configuration starts PostgreSQL, applies the Alembic migrations, and runs the FastAPI API and Vite development server. Open forwarded port 5173 to use the application. The development tools run in the remote workspace; they do not need to be installed on your laptop.

For browser-only development, the project must first be placed in a Git repository that the cloud workspace can open. No local Node.js, Python, or PostgreSQL installation is required.

## Current scope

The catalogue is sample metadata and is independent of Workday. Saved table definitions are persisted by the backend. The backend creates an empty PostgreSQL table for each design, and the relationship editor adds real foreign-key constraints between created tables. Loading and editing business records, authentication, and production deployment are later project milestones.

See [frontend/README.md](frontend/README.md) and [backend/README.md](backend/README.md) for service details.
