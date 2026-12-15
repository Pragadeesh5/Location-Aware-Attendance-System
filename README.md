# PTC Lab — Location-Aware Attendance

A React and Express college attendance MVP with server-side geofencing, student/admin accounts, attendance reports, and persistent email reminder jobs.

## Start here

1. Install Node.js 22+ and Docker Desktop with Linux containers.
2. Extract this ZIP and open a terminal in `location-aware-attendance`.
3. Run the setup helper. It creates private environment files with generated secrets and preserves existing files.
4. Start the services.

```powershell
node scripts/setup.mjs
docker compose up --build -d
docker compose ps
```

Open the application at **http://localhost:8080**. Open the local test email inbox at **http://localhost:8025**.

The Docker stack includes the React frontend, Express API, MongoDB, reminder worker, and Mailpit. Mailpit captures development emails locally. MongoDB data persists in a Docker volume. This Compose configuration is for local development.

To stop services while retaining attendance data:

```powershell
docker compose down
```

To inspect logs:

```powershell
docker compose logs --tail=100 server worker
```

## First demonstration

1. Open the registration page and select Admin.
2. Read `ADMIN_INVITE` from the root `.env` for Docker, or `server/.env` for local Node development. Paste it into the private invitation field.
3. Create the PTC Lab venue. Enter the actual lab latitude and longitude. The default radius is 50 meters.
4. Open a separate browser profile or private window and register student accounts.
5. Return to the admin account and create a session starting a few minutes ahead.
6. Wait for the session to open. A student presses **Mark attendance**, allows location access, and receives a success or rejection message.
7. View the dashboard and queue an absentee reminder. Check the Mailpit inbox.

**Actual lab coordinates were not provided.** The venue form intentionally starts with blank coordinates. The preview fixture uses a clearly labeled sample location.

Students must register before the session is created. A session captures the shared student cohort at creation time. The MVP supports up to 5,000 students per session. It does not yet model departments, sections, or course enrollment.

## 3.5-hour team plan

| Time | Person A — Backend | Person B — Frontend |
| --- | --- | --- |
| 0:00–0:20 | Configure MongoDB, Express, health check | Configure Vite, router, Axios and mocks |
| 0:20–1:05 | Auth, RBAC, venue and session APIs | Login, registration, venue/session forms |
| 1:05–1:50 | Geofence, timestamps, duplicate protection | Student check-in and GPS error states |
| 1:50–2:35 | Reports and persistent reminder batches | Dashboard, chart, search, pagination |
| 2:35–3:05 | Security and Docker checks | Connect live endpoints, mobile checks |
| 3:05–3:30 | Concurrent request and SMTP tests | Acceptance tests, PR review and demo |

The API contract is in [docs/API.md](docs/API.md). Both developers should agree on it before changing endpoint names or payloads.

## Run without Docker

Install MongoDB locally or create a MongoDB Atlas database. Edit `server/.env` after running the setup helper.

Terminal 1:

```powershell
cd server
npm install
npm run dev
```

Terminal 2:

```powershell
cd client
npm install
npm run dev
```

Terminal 3, after configuring SMTP:

```powershell
cd server
npm run worker
```

Open **http://localhost:5173**. Vite proxies `/api` to port 4000. The API checks the frontend Origin header, so keep `FRONTEND_ORIGIN=http://localhost:5173` for this mode.

For local SMTP testing, Docker can run only MongoDB and Mailpit, but MongoDB has no published host port in the included Compose file. Use the full stack or your own local/Atlas database for host Node development.

For Gmail SMTP, use these server environment settings:

```dotenv
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_REQUIRE_TLS=true
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-google-app-password
SMTP_FROM=PTC Lab <your-email@gmail.com>
```

Use a provider-supported app password. Keep all credentials in local environment files or the hosting provider's secret settings.

## Frontend preview for Person B

Set `VITE_MOCK_API=true` in `client/.env`, restart Vite, then sign in with `admin@example.test` or `student@example.test` and any password. A prominent preview banner identifies simulated data. Mock data lives in memory and resets on refresh. Real geofencing, RBAC and email delivery are verified against the backend.

Restore `VITE_MOCK_API=false` for integration and deployment.

## Behavior and architecture

- Routes validate and authorize requests, controllers translate HTTP, services implement business rules, and Mongoose models persist data.
- Student identity comes from the authenticated cookie. Attendance payloads cannot choose another student.
- Haversine distance is calculated on the server against the session's captured venue.
- Start time is inclusive and end time is exclusive. The server records the acceptance timestamp.
- Accuracy over 100 m is rejected. Distances use full precision for acceptance and rounded values for messages.
- The unique student/session index prevents simultaneous duplicate check-ins.
- All list endpoints are paginated. Present/absent lists search by name or email before pagination.
- Session venue snapshots and rosters preserve historical reporting. Venue deletion archives a venue. Session editing/deletion is restricted to future sessions.
- API instances hold no session or job state in process memory. MongoDB stores rate-limit counters and persistent reminder jobs.
- A separate worker atomically claims recipients in batches. Repeated requests return the existing reminder run.
- Before sending, the worker rechecks attendance. A check-in racing with SMTP can still result in a reminder.
- Interrupted or uncertain SMTP sends become `unknown` and are not automatically retried. SMTP acceptance is shown as `sent`; it does not confirm inbox delivery.
- Authentication uses a 30-minute JWT in an httpOnly, SameSite Strict cookie, with Secure enabled in production. Expired sessions return to login. Logout clears the browser cookie. A separately copied token remains valid until expiration.
- Zod validates typed inputs. MongoDB sanitization, Helmet, restricted CORS, Origin checks, and shared rate limits provide additional protections.

See [docs/SCHEMAS.md](docs/SCHEMAS.md), [docs/SECURITY.md](docs/SECURITY.md), and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Verification

```powershell
cd server
npm test
npm run test:integration
cd ../client
npm run build
```

Integration tests use an isolated temporary MongoDB and may download a MongoDB binary. The test SMTP transport is simulated, so integration tests do not email anyone. GitHub Actions runs these checks on pushes and pull requests.

See [docs/TESTING.md](docs/TESTING.md) for Chrome Sensors, real devices, role checks, email recovery, and a demo checklist. See [docs/VERIFICATION.md](docs/VERIFICATION.md) for the checks actually performed on this package.

Dependencies are specified in package manifests. This environment could not download dependencies, so lockfiles could not be generated here. After the first successful `npm install` in both folders, commit the generated lockfiles. Switch Docker and CI installation commands to `npm ci` once those lockfiles are tracked.

## GitHub collaboration

Follow [docs/GITHUB_WORKFLOW.md](docs/GITHUB_WORKFLOW.md) for exact commands, collaborator setup, the two branches, pull requests, merges, and conflict resolution. No repository has been created or published by this delivery.

## File guide

- `client/` contains the React application and frontend mock adapter.
- `server/` contains the API, reminder worker, and tests.
- `docs/` contains the contract, schemas, security notes, deployment guide, and team workflow.
- `scripts/setup.mjs` generates environment files.
- `compose.yaml` runs the complete local stack.
- `.github/workflows/ci.yml` checks backend tests and frontend build.

The complete generated directory tree is in [docs/FOLDER_STRUCTURE.md](docs/FOLDER_STRUCTURE.md).
