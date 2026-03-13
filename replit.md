# SmartLead AI

## Overview

AI-powered intelligent lead scoring and sales recommendation system. Helps sales teams analyze customer interactions, prioritize leads, detect spam, and get recommended next actions.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (artifacts/smartlead)
- **API framework**: Express 5 (artifacts/api-server)
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Charts**: Recharts
- **Routing**: Wouter
- **Animations**: Framer Motion

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── smartlead/          # React + Vite frontend (served at /)
│   └── api-server/         # Express API server (served at /api)
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
│       └── src/schema/
│           ├── users.ts
│           ├── leads.ts
│           └── interactions.ts
├── scripts/                # Utility scripts
└── ...
```

## Application Pages

1. **Home** (`/`) — Marketing landing page with features, stats, CTA
2. **Login** (`/login`) — Dual login for Sales Rep and Admin, demo buttons
3. **Dashboard** (`/dashboard`) — Lead list with filters, search, charts
4. **Lead Detail** (`/leads/:id`) — Full profile, interaction history, add interaction
5. **Admin Panel** (`/admin`) — Override lead scores, verify sentiment, mark spam

## Demo Credentials

- **Sales Rep**: sales@demo.com / demo123
- **Admin**: admin@smartlead.ai / admin123

## AI Scoring Engine

Located at `artifacts/api-server/src/lib/aiScoring.ts`:
- Sentiment analysis via keyword matching (positive/negative/neutral)
- Spam detection via keyword patterns + disposable email domains
- Lead scoring 0-100 based on sentiment, interaction frequency, intent signals
- Next action recommendations based on lead stage

## API Endpoints

- `POST /api/auth/login` — Login
- `POST /api/auth/logout` — Logout
- `GET /api/auth/me` — Current user
- `GET /api/leads` — List leads (filter by status, search, sort)
- `POST /api/leads` — Create lead
- `GET /api/leads/:id` — Get lead
- `PUT /api/leads/:id` — Update lead
- `GET /api/leads/:id/interactions` — Get interactions
- `POST /api/leads/:id/interactions` — Add interaction (triggers AI re-scoring)
- `GET /api/admin/leads` — Admin: all leads
- `PUT /api/admin/leads/:id/score` — Admin: override score/sentiment
- `GET /api/admin/stats` — Dashboard statistics

## Score Status Mapping

- 0-39: low / spam
- 40-59: medium
- 60-79: medium
- 80-100: high

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json`. Root `tsconfig.json` lists all lib packages as project references.
