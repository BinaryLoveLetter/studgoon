# StudGoon Backend

Minimal SaaS backend scaffold for subscription-grade automation.

## Start

```bash
npm run backend:dev
```

## Implemented API Groups

- `POST /api/auth/register`, `POST /api/auth/login`
- `POST /api/billing/checkout/stripe`
- `POST /api/billing/checkout/china`
- `POST /api/billing/webhook/stripe`
- `GET /api/usage`, `POST /api/usage/increment`
- `POST /api/llm/proxy/chat`
- `POST /api/image/proxy/submit`, `POST /api/image/proxy/status/:taskId`
- `POST /api/storage/upload`, `GET /api/storage/migrate-plan`
- `POST /api/storage/migrate-postgres/init`
- `POST /api/render/jobs`, `GET /api/render/jobs/:jobId`
- `GET /api/platform/public/projects/:projectId`
- `POST /api/platform/webhooks/content-published`
- `GET /api/marketplace/items`, `POST /api/marketplace/items`
- `POST /api/ai/lora/train`, `POST /api/ai/voice/clone`, `GET /api/ai/jobs/:jobId`
- `POST /api/ai/continuity/check`

## Notes

- Local JSON storage is used for quick iteration in `backend/data/db.json`.
- PostgreSQL schema bootstrap is in `backend/services/postgres.js`.
- Render queue and AI training jobs are simulated jobs for now.
