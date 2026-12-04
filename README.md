# MetaDexaAdmin

Read-only admin dashboard. See CLAUDE.md for commands and architecture.

## Deploying

Rate-limit `POST /api/auth/proof` at the host or CDN. It is public, and each call makes a request to the admin API.
