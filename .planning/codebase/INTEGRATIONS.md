# External Integrations

**Analysis Date:** 2025-02-15

## APIs & External Services

**No Third-Party APIs Integrated**
- Application is fully self-contained
- No Stripe, payment gateways, or external service SDKs detected
- No external data sources or third-party SaaS integrations

## Data Storage

**Databases:**
- PostgreSQL 16+ (running in Docker via docker-compose.yml)
  - Connection: `DATABASE_URL` env var (format: `postgresql://user:password@host:port/database`)
  - Client: Prisma @prisma/client@6.5.0
  - Current dev config: `postgresql://thinkpaper:thinkpaper@localhost:5432/thinkpaper`

**Database Schema:**
Located in `server/prisma/schema.prisma`

Tables:
- `User` - User authentication and account data
  - id (String, cuid primary key)
  - email (String, unique)
  - password (String, hashed with bcryptjs)
  - name (String, optional)
  - createdAt, updatedAt (timestamps)
  - Relation: sessions (one-to-many)

- `Session` - Workspace/board sessions for users
  - id (String, cuid primary key)
  - title (String, default "Untitled Session")
  - nodes (JSON - array of React Flow nodes)
  - edges (JSON - array of React Flow edges)
  - theme (String - "neuron" or "clean")
  - viewport (JSON - camera position and zoom)
  - edgeCounter (Int - counter for edge IDs)
  - showOrder (Boolean)
  - createdAt, updatedAt (timestamps)
  - userId (String, foreign key with cascade delete)
  - Index on userId for query performance

**File Storage:**
- None - Application uses JSON serialization in database
- No file uploads or external storage buckets

**Caching:**
- None configured - Session data loaded directly from PostgreSQL
- Autosave mechanism uses debounced in-memory state before database save

## Authentication & Identity

**Auth Provider:**
- Custom JWT-based authentication (no third-party auth service)

**Implementation:**
- Backend: Express routes `/api/auth` with register/login endpoints
- Password hashing: bcryptjs@2.4.3 with 10 salt rounds
- Token generation: jsonwebtoken@9.0.2, 7-day expiry
- Token storage: localStorage on frontend with key `token`
- Token verification: Bearer token in Authorization header
- JWT_SECRET from environment (required env var)

**User Endpoints:**
- `POST /api/auth/register` - Create new user account
- `POST /api/auth/login` - Authenticate user, returns JWT token
- `GET /api/auth/me` - Get current authenticated user profile (protected)

**Session Management:**
- Token stored in browser localStorage
- Validated on page load via `AuthContext` and `useAuth` hook
- Valid sessions persist across page reloads

## Monitoring & Observability

**Error Tracking:**
- None - Errors logged to console via console.error()
- No Sentry, DataDog, or error tracking service integrated

**Logs:**
- Console logging only
- Backend logs to stdout (Express request logs via console)
- Frontend logs to browser console

## CI/CD & Deployment

**Hosting:**
- Not specified - Application is self-hosted capable
- Likely deployed to: VPS, containerized service, or cloud VM

**CI Pipeline:**
- None detected - No GitHub Actions, GitLab CI, or deployment automation

**Docker:**
- docker-compose.yml for PostgreSQL 16-alpine
- No production Dockerfile detected for application

**Deployment Structure:**
- Frontend: Vite build outputs static files + JS bundles
- Backend: Express server (runs on port 3001 default)
- Database: PostgreSQL container

## Environment Configuration

**Required env vars (Backend):**
- `DATABASE_URL` - PostgreSQL connection string
  - Format: `postgresql://user:password@host:port/database`
  - Example: `postgresql://thinkpaper:thinkpaper@localhost:5432/thinkpaper`

- `JWT_SECRET` - Secret key for signing JWT tokens
  - Required for auth to work
  - Fallback: 'fallback-secret' if not set (development only)
  - Must be changed for production

- `PORT` (optional) - Backend server port
  - Default: 3001 if not set

**Optional env vars:**
- `NODE_ENV` - Not explicitly used in codebase

**Secrets location:**
- Backend: `server/.env` file (git-ignored)
- Frontend: No secrets file (configuration via vite.config.ts)

**Development config:**
- Current .env contains hardcoded credentials for localhost development
- Database: `localhost:5432`
- Default JWT_SECRET: "dev-secret-change-in-production"

## Webhooks & Callbacks

**Incoming Webhooks:**
- None - Application has no webhook endpoints

**Outgoing Webhooks:**
- None - Application does not call external webhooks

## API Communication

**Frontend → Backend:**
- All calls proxied through `/api` to `http://localhost:3001` (dev)
- Base URL: `/api` (configured in `src/lib/api.ts`)
- Vite proxy configured in `vite.config.ts`

**API Endpoints Structure:**

Authentication:
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user (requires Bearer token)

Sessions (all require Bearer token):
- `GET /api/sessions` - List user's sessions
- `POST /api/sessions` - Create new session
- `GET /api/sessions/:id` - Fetch specific session
- `PUT /api/sessions/:id` - Update session (autosave)
- `DELETE /api/sessions/:id` - Delete session

Health Check:
- `GET /api/health` - Server health status

**Request Format:**
- Content-Type: application/json
- Authorization: Bearer {JWT_TOKEN}
- Body: JSON payloads up to 10MB limit (configured in Express)

**Response Format:**
- Success: HTTP 200-201 with JSON response
- Errors: HTTP 4xx/5xx with `{ error: "message" }` format

---

*Integration audit: 2025-02-15*
