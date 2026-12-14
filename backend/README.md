# Backend

FastAPI service for the sample data catalogue, recommendations, saved designs, and PostgreSQL table creation.

- `GET /api/health` — service status
- `GET /api/catalogue` — objects and fields
- `GET /api/designs` — saved designs
- `POST /api/designs` — persist a design and create its empty PostgreSQL table
- `POST /api/designs/{id}/relationships` — add a database foreign-key relationship to another saved design
- `DELETE /api/designs/{id}/relationships/{target_id}` — remove the database relationship

The physical table name uses a sanitized version of the design name and a generated suffix. It has an internal UUID primary key. A selected business-key field is unique and can be referenced by another designed table. Relationships add PostgreSQL foreign-key constraints. This first milestone does not include authentication or row entry/editing.
