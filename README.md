# User Service

Standalone microservice for user profiles, roles, and KYC verification.

## Tech Stack

- TypeScript + Express v5
- SQLite (better-sqlite3) — switchable to PostgreSQL via .env
- ESM modules

## Quick Start

```bash
# Install dependencies
npm install

# Copy environment
cp .env.example .env

# Start development server
npm run dev
```

## API Endpoints

All return JSON. Prefix: `/api/users/`

### Health

```
GET /health
```

### User Profiles

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST   | /api/users | Create user profile |
| GET    | /api/users/:id | Get user profile |
| PUT    | /api/users/:id | Update user profile |
| GET    | /api/users | List users (with ?role=, ?page=, ?limit=) |
| PUT    | /api/users/:id/role | Update role |

### KYC

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST   | /api/users/:id/kyc | Submit KYC |
| GET    | /api/users/:id/kyc | Get KYC status |

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| PORT | 3002 | Server port |
| DATABASE_URL | sqlite://data/user-service.db | Database connection |
| NODE_ENV | development | Environment |

## Running in Production

```bash
npm run build
npm start
```
