# Software Requirements Specification: GEM Smart Guide

Student capstone project (Full-Stack Web Programming). Not the official museum website.

## 1. Purpose and scope
GEM Smart Guide helps visitors of the Grand Egyptian Museum explore the collection, plan a visit and read hieroglyphic inscriptions from photographs.
Staff maintain the content; a recognition service proposes readings that a human expert must confirm. The system is bilingual (English / Arabic, full RTL).

**Out of scope:** ticket sales, payments, live indoor positioning, official museum data (prices, hours and artifact locations are stored as `needs_verification` until an administrator confirms them).

## 2. Users and roles
| Role | Description | Key permissions |
|---|---|---|
| Anonymous visitor | Browses the public site | browse exhibits, search, FAQ, guide map, contact form |
| `visitor` (registered) | Logged-in user | everything above + hieroglyph scans, favorites, account settings |
| `staff` | Museum content editor | manage exhibits (images, audio, QR), FAQs, facilities, locations, dictionary; review translations; read messages |
| `super_admin` | Administrator | everything staff can do + manage users and roles |

Permissions are enforced in backend middleware (role is re-read from the database on every request).

## 3. Functional requirements
| ID | Requirement |
|---|---|
| FR-1 | Register, log in and log out; password hashed with bcrypt; session in an HTTP-only cookie (JWT). |
| FR-2 | Browse exhibits with server-side search, category filter, sorting and pagination (EN/AR). |
| FR-3 | View exhibit detail: gallery, description, significance, location link, audio guide per language, related exhibits. |
| FR-4 | Registered users can add/remove exhibits to **favorites** and list them (many-to-many users ↔ exhibits). |
| FR-5 | Global search over exhibits, FAQs and facilities with Arabic normalisation; searches are logged for analytics. |
| FR-6 | Museum guide: schematic map of the GEM Complex with pins, location search, straight-line guide between two places. Staff place pins by clicking the map. |
| FR-7 | Visitor services and FAQ pages with a "needs verification" badge for unconfirmed information. |
| FR-8 | Hieroglyph translator: upload or photograph an inscription, rotate / crop, submit; progress shown live. |
| FR-9 | The worker analyses the image in bands, matches signs to the Gardiner dictionary, shows Unicode glyphs, transliteration and (only if confidence ≥ threshold) a translation. Nothing is invented. |
| FR-10 | Staff review queue: approve, correct or reject machine results; the owner is notified over WebSocket. |
| FR-11 | Users keep, delete and revisit their scans (private storage, signed URLs). |
| FR-12 | Admin dashboard with charts (searches per day, top searches, top exhibits, scans by status, recent activity). |
| FR-13 | Admin CRUD for exhibits, categories, FAQs, facilities, locations, visitor info, symbol dictionary; image upload (multi-file), audio upload, QR code generation. |
| FR-14 | QR codes resolve to an exhibit page and count scans. |
| FR-15 | Contact form with honeypot and rate limit; staff read and triage messages. |
| FR-16 | Real-time client-side form validation with accessible error messages; server re-validates everything. |

## 4. Non-functional requirements
| ID | Requirement |
|---|---|
| NFR-1 Security | Parameterised SQL, Zod validation, HTML sanitisation, strict CORS, Helmet, CSRF header, rate limiting, no secrets in Git, RLS enabled on every table. |
| NFR-2 Performance | Indexed lookups, paginated lists (max 100), images shrunk before upload and storage, heavy work in a background worker. |
| NFR-3 Accessibility | Keyboard operable, visible focus, labels and `aria-*` on form controls, WCAG 2.1 AA colour contrast target. |
| NFR-4 Responsiveness | Layouts adapt at 375 px, 768 px and 1440 px. |
| NFR-5 Reliability | `/api/health` endpoint; stuck scans are re-queued on start; failures are shown to the user instead of silently swallowed. |
| NFR-6 Honesty | AI output is always labelled unverified until a human approves it; below the confidence threshold no translation is stored. |
| NFR-7 Maintainability | Migrations, seeds, OpenAPI document, automated tests, CI/CD pipeline. |
| NFR-8 Localisation | All UI text in `en.json` / `ar.json` with key parity; RTL layout. |

## 5. Main use cases
1. **Read an inscription** – Visitor logs in → uploads a photo → sees live progress → reads signs with glyphs → staff later approve or correct the reading → visitor is notified.
2. **Publish an exhibit** – Staff creates an exhibit → uploads several photos (auto-shrunk) → records an audio guide → generates a QR code → sets status *published*.
3. **Save for later** – Visitor taps the heart on exhibits and opens *Favorites*.
4. **Find a gallery** – Visitor opens the guide, selects *From* and *To*, sees both pins and a straight-line guide.

## 6. Constraints and assumptions
- Hosting: Vercel (client), Render (API), Supabase (PostgreSQL + Storage).
- Recognition uses an external model API; its quality limits recognition of weathered or dense inscriptions, which is why every result is reviewed by a human.
- Museum facts are not invented; pin positions on the map were read from the published map picture and need verification.

## 7. Traceability to the course rubric
See `docs/RUBRIC_CHECKLIST.md`.
