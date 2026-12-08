# Rubric checklist

| Requirement (specification §2) | Where it is met |
|---|---|
| Component-based frontend, protected routes | React 18 + React Router; `client/src/components/ProtectedRoute.jsx` |
| Responsive & accessible | Tailwind responsive classes; `aria-*`, labels, focus styles. **Manual check at 375 / 768 / 1440 px still to be done by the team** |
| Dashboard with charts, server-side pagination, multi-criteria filtering, real-time validation | `pages/admin/Dashboard.jsx` (Recharts); `utils/pagination.js`; filters on exhibits/FAQs/dictionary; `lib/validators.js` + `useValidation.js` |
| REST API with versioning and central error handling | `/api/v1/...`, `middleware/errorHandler.js`, Swagger at `/api/docs` |
| bcrypt + JWT/HTTP-only cookie, ≥ 3 roles, backend permissions | `routes/v1/auth.js`, `middleware/auth.js` (visitor / staff / super_admin) |
| ≥ 3 advanced workflows | WebSockets (Socket.IO), background job queue (`jobs/scanWorker.js`), cloud file storage (Supabase), external recognition API |
| 6–8+ entities, one-to-many **and many-to-many** | 21 tables; many-to-many: `favorites` (users ↔ exhibits), `detected_symbols` (scans ↔ dictionary signs) |
| FK constraints, migrations, seeds, indexes | `server/db/migrations/001–009`, `server/db/seeds/`, 38 secondary indexes |
| OWASP: injection, XSS, CORS, env vars, rate limiting | parameterised queries, Zod, `middleware/sanitize.js`, CORS allow-list, `.env` ignored, `express-rate-limit` |
| ≥ 15 automated tests | 51 server tests (Jest + Supertest) + 21 client tests (Vitest + Testing Library) |
| Git hygiene | **To be shown by the team**: branches, PRs, balanced commits |
| Live HTTPS deployment, CI/CD, health check, README with URLs, diagrams, credentials | `render.yaml`, `vercel.json`, `.github/workflows/ci.yml`, `/api/health`, README. **Live URLs to be filled in by the team** |
| M1 documents: SRS, ERD, OpenAPI, wireframes | `docs/SRS.md`, `docs/diagrams/erd.*`, `/api/docs`, `docs/wireframes/` |
| Final PDF report | `docs/GEM-Smart-Guide-Technical-Report.pdf` |
