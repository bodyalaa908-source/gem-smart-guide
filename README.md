# GEM Smart Guide

Digital visitor assistance platform for the Grand Egyptian Museum: bilingual (English / Arabic, full RTL), searchable artifact collection with **favorites**, visitor services, FAQ, an interactive **GEM Complex map**, QR codes, audio guides, an admin dashboard with charts, and an image-based **Hieroglyphics Translator** built to be academically honest (it never invents a translation).

> Student capstone project. Not the official museum website. Prices, hours, rules and artifact locations are **not** invented: they are stored as `needs_verification` until an administrator confirms them.

## Live deployment
| | URL |
|---|---|
| Frontend (Vercel) | **`https://<your-app>.vercel.app`** ← team: fill in |
| API (Render) | **`https://<your-api>.onrender.com/api`** ← team: fill in |
| API docs (Swagger) | `https://<your-api>.onrender.com/api/docs` |
| Health check | `https://<your-api>.onrender.com/api/health` |
| Repository | **`<GitHub URL>`** (instructor added as collaborator) ← team: fill in |

## Test credentials (one account per role)
Create them once with `SEED_DEMO_USERS=true DEMO_PASSWORD=<min 12 chars> npm run seed` (Render shell, or locally against the same database).

| Role | Email | Password | What to try |
|---|---|---|---|
| `super_admin` | `admin@gem-demo.test` | the `DEMO_PASSWORD` you chose | Admin → Users (change roles), everything below |
| `staff` | `staff@gem-demo.test` | the `DEMO_PASSWORD` you chose | Admin → Exhibits (upload images), Locations, Dictionary, Reviews |
| `visitor` | `visitor@gem-demo.test` | the `DEMO_PASSWORD` you chose | Favorites, Translator, My scans |

Write the chosen password here before submitting: `__________`. Never enable demo accounts on a real production site.

## Architecture
```mermaid
flowchart LR
  subgraph Browser["Visitor / Staff browser"]
    SPA["React SPA<br/>Vite · Tailwind · i18next (EN/AR, RTL)<br/>protected routes · Recharts"]
  end
  subgraph Vercel["Vercel (HTTPS)"]
    CDN["Static hosting + SPA rewrites"]
  end
  subgraph Render["Render (HTTPS)"]
    API["Express REST API /api/v1<br/>helmet · CORS · rate limits · Zod · sanitiser<br/>JWT in HTTP-only cookie · RBAC"]
    WS["Socket.IO<br/>live scan / review notifications"]
    Q["Background worker<br/>DB-backed queue (SKIP LOCKED)"]
    Docs["Swagger UI /api/docs · /api/health"]
  end
  subgraph Supabase["Supabase"]
    PG[("PostgreSQL<br/>21 tables · migrations · RLS")]
    ST[["Storage<br/>public bucket: exhibit images, audio<br/>private bucket: visitor scans (signed URLs)"]]
  end
  AI["Recognition provider<br/>Gemini (free tier) or Claude vision"]
  GH["GitHub Actions CI/CD<br/>tests · build · deploy hook"]

  SPA -->|static files| CDN
  SPA -->|"REST + cookie"| API
  SPA <-->|WebSocket| WS
  API --- WS
  API --> PG
  API --> ST
  API -->|enqueue scan| Q
  Q --> PG
  Q --> ST
  Q -->|"image bands → JSON"| AI
  GH -->|deploy| Render
  GH -->|deploy| Vercel
```
Rendered diagrams: [`docs/diagrams/architecture.png`](docs/diagrams/architecture.png), [`docs/diagrams/erd.png`](docs/diagrams/erd.png) (database), [`docs/diagrams/scan-sequence.png`](docs/diagrams/scan-sequence.png) (translator pipeline).

## Stack
| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, React Router, i18next (EN/AR + RTL), Recharts, socket.io-client |
| Backend | Node.js, Express 4, REST `/api/v1`, Zod validation, Socket.IO, Swagger UI at `/api/docs` |
| Database | **Supabase Postgres** (direct `pg` connection, parameterized SQL, SQL migrations, RLS enabled), 21 tables |
| Storage | **Supabase Storage**: public bucket (exhibit images, audio) + private bucket (visitor scans, signed URLs) |
| Auth | bcrypt (bcryptjs) + JWT in an HTTP-only cookie, RBAC from the `roles` table, checked in the DB on every request |
| Background jobs | DB-backed queue (`FOR UPDATE SKIP LOCKED`) processed by an in-process worker |
| Recognition | Pluggable provider layer: **Google Gemini (free tier)** when `GEMINI_API_KEY` is set, Claude vision when `ANTHROPIC_API_KEY` is set, otherwise an honest "unavailable" provider |
| Tests | Jest + Supertest (server), Vitest + Testing Library (client) |

## Project layout
```
client/   React app (pages, components, admin area, i18n/en.json + ar.json, __tests__/)
server/   Express API
  db/migrations/   001-009 .sql   (21 tables + triggers + RLS)
  db/seeds/        reference data, symbol dictionary, map pins (no invented facts)
  src/routes/v1/   auth, users, exhibits, favorites, faqs, facilities, locations, search, hieroglyphics, translations, audio, qr, admin
  src/services/    storage, images, search, scanProcessor, providers/
  tests/           Jest + Supertest
docs/     SRS, ERD, architecture + sequence diagrams, wireframes, rubric checklist, technical report (PDF)
```

## Run locally
1. **Supabase**: create a project. Copy the *Session pooler* connection string, the project URL and a secret / service_role key. (Both storage buckets are created automatically on first start.)
2. **Server**
   ```bash
   cd server
   cp .env.example .env      # fill in values
   npm install
   npm run migrate           # creates all tables
   npm run seed              # reference data (+ first super admin if ADMIN_EMAIL / ADMIN_PASSWORD are set)
   npm run dev               # http://localhost:4000  (docs: /api/docs)
   ```
3. **Client**
   ```bash
   cd client
   npm install
   npm run dev               # http://localhost:5173
   ```
4. Optional: put a licensed photo of the museum at `client/public/hero.jpg` for the homepage hero. The guide map uses `client/public/map.png`. Upload real artifact images from **Admin → Exhibits** (several at once; large phone photos are shrunk automatically).

### Environment variables (server)
| Variable | Purpose |
|---|---|
| `DATABASE_URL`, `DB_SSL` | PostgreSQL connection |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET`, `SUPABASE_PRIVATE_BUCKET` | Storage |
| `JWT_SECRET` (≥ 32 chars), `COOKIE_SAMESITE`, `CLIENT_ORIGIN` | Auth and CORS |
| `GEMINI_API_KEY` (free: aistudio.google.com/apikey), `GEMINI_MODEL` | Recognition (free option) |
| `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL` | Recognition (alternative) |
| `RECOGNITION_MIN_CONFIDENCE` (0.6), `RECOGNITION_BANDS` (3) | Honesty threshold; number of image bands analysed separately |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | First super admin (seed) |
| `SEED_DEMO_USERS`, `DEMO_PASSWORD` | Optional demo accounts (seed) |

## Roles
| Role | Can do |
|---|---|
| `visitor` | browse, search, favorites, upload hieroglyph images, keep/delete own scans, manage own account |
| `staff` | everything content-related, review translations, update FAQs/facilities/locations (incl. map pins); **cannot** manage users or roles |
| `super_admin` | all of the above + user management + role changes (cannot change own role) |

Permissions are enforced in the API middleware, not just by hiding buttons.

## Hieroglyphics translator: how it stays honest
1. Upload (JPG/PNG/WebP, 15 MB, content verified by magic bytes) → stored in the **private** bucket → job queued.
2. Worker: auto-orient, contrast normalisation, resize; tall images are cut into overlapping bands that are analysed one by one and merged.
3. Signs are matched to the **symbol dictionary** by Gardiner code; signs not in the dictionary are shown as "not in the reviewed dictionary" and are never auto-added. Every sign is shown with its Unicode glyph (*Noto Sans Egyptian Hieroglyphs*) and its Egyptological transliteration.
4. If overall confidence is below the threshold (`RECOGNITION_MIN_CONFIDENCE`, default 0.6) **no transliteration or translation is stored**.
5. Every machine result is `pending_review` and labelled *AI-generated, unverified* until staff approve, correct, or reject it. Rejected results are hidden from the visitor.
6. Without an API key nothing is recognised and nothing is faked: the scan goes straight to the staff review queue, where an expert can enter a reading manually.
7. Owner is notified live over WebSocket when processing finishes and when review is decided.

The seeded signs (24 uniliteral + 20 common ones) are `pending` (not `verified`) until an Egyptologist reviews them in **Admin → Hieroglyph dictionary**.

## Security
Parameterized SQL everywhere · Zod validation on all inputs · HTML tags stripped from all JSON input (`middleware/sanitize.js`) · bcrypt hashes · HTTP-only, SameSite cookies · CSRF header (`X-Requested-With: gem-web`) on all mutating requests · strict CORS · Helmet · rate limits (global, login, uploads, contact) · upload validation by magic bytes · private bucket + signed URLs for user images · RLS enabled on every table so the Supabase REST API exposes nothing · no secrets in the frontend or in Git · uniform login errors with constant-time comparison · scan ownership returns 404 (hides existence).

## Tests
```bash
cd server && npm test        # 51 tests (Jest + Supertest), needs TEST_DATABASE_URL (a separate database)
cd client && npm test        # 21 tests (Vitest + Testing Library)
```
Server tests cover auth, authorization, validation, exhibits CRUD/pagination/filter/sort, uploads, search (EN/AR), FAQs, contact, QR, audio, favorites, sanitisation, the scan pipeline, review flow, WebSocket notification and unit tests for the recognition output rules. They use in-memory storage and the "unavailable" provider, but **do write to the database in `DATABASE_URL`**: set `TEST_DATABASE_URL` to a separate database. They clean up the rows they create.
Client tests cover the validators, login/register forms (real-time validation), the favorite button, route guards, pagination and the image-preparation helper.

## Deployment
| Part | Service | Notes |
|---|---|---|
| Database + storage | Supabase | managed cloud PostgreSQL + Storage |
| API | Render (see `render.yaml`) | root `server`, start `npm run migrate && npm start`, health check `/api/health`. Set `COOKIE_SAMESITE=none` and `CLIENT_ORIGIN=<your Vercel URL>` |
| Client | Vercel | root `client`, build `npm run build`, output `dist`, env `VITE_API_URL=https://<your-api>.onrender.com/api` (`vercel.json` handles SPA routing) |
| CI/CD | GitHub Actions (`.github/workflows/ci.yml`) | tests + build on every push; on `main` triggers the Render deploy hook (`RENDER_DEPLOY_HOOK_URL` secret) |

HTTPS is provided by Render and Vercel. Free Render instances sleep after inactivity: open the health URL a minute before a demonstration.

## Documentation
[`docs/SRS.md`](docs/SRS.md) · [`docs/diagrams/`](docs/diagrams) · [`docs/wireframes/`](docs/wireframes) · [`docs/RUBRIC_CHECKLIST.md`](docs/RUBRIC_CHECKLIST.md) · `docs/GEM-Smart-Guide-Technical-Report.pdf` · Swagger at `/api/docs`.

## What has and has not been verified
Verified: all migrations and seeds against Postgres 16; the 51 server tests against a real Postgres database; server boot and health.
**Not** verified (needs your environment): real Supabase Storage uploads, the live recognition API with a real key, real hosted deployment, the client test suite and production build (they need `npm install`), a visual pass in a browser at 375 / 768 / 1440 px, and Playwright end-to-end tests (not written).

---
## ملخص بالعربية
منصة رقمية لزوار المتحف المصري الكبير (عربي/إنجليزي مع دعم RTL كامل): بحث، معارض، مفضلة، خدمات الزوار، أسئلة شائعة، خريطة تفاعلية لمجمع المتحف، رموز QR، أدلة صوتية، لوحة تحكم بالرسوم البيانية، ومترجم هيروغليفي لا يخترع ترجمة أبداً: أي نتيجة غير مؤكدة تُحجب أو تُرسل لمراجعة بشرية. الأسعار والمواعيد والقواعد غير مؤكدة وموسومة "بحاجة إلى تحقق" حتى يؤكدها المسؤول. للتشغيل اتبع خطوات "Run locally" أعلاه.
