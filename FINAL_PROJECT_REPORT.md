# EstateHub Final Project Audit Report

**Project:** EstateHub – Online Property Listing and Management System  
**Course:** Web Development-II (CA222B)  
**Audit date:** 2026-12-16  
**Stack:** MongoDB, Express.js, React.js/Vite, Node.js

## 1. Errors identified

- Retry buttons on Home, Dashboard, Favorites, Sent Inquiries, My Properties, and Received Inquiries passed the click event to request functions as if it were an Axios `AbortSignal`. Retrying could fail before a request was sent.
- Authentication restoration cleared a valid local session on network/server errors, and the Axios interceptor treated failed login/registration responses as expired-session responses.
- The favorites API populated and returned property owners' email and phone even though the favorites UI only needs their name.
- Property creation and inquiry create/reply handlers returned raw unexpected server error messages in HTTP 500 responses.
- The browser tab title used “RealEstate Pro” rather than the EstateHub project name.
- Environment ignore patterns did not cover all `.env.*` variants.
- README setup instructions omitted dependency installation and did not document all current configuration/API behavior.
- `npm audit` reported unresolved dependency advisories (details in section 7).

No syntax or editor diagnostic errors were found in the reviewed source. The remaining dependency findings mean the project should **not** be described as error-free or production-ready.

## 2. Errors corrected

- Updated all six retry buttons to invoke request functions without passing the click event.
- Kept a cached session on transient profile-verification errors; session state is cleared on 401 responses. Failed login and registration 401s no longer trigger global logout behavior.
- Restricted favorite-list owner population to the public `name` field.
- Replaced raw unexpected error messages with safe generic HTTP 500 messages in the affected property and inquiry handlers.
- Updated the page title and added a short page description.
- Expanded `.gitignore` to exclude `.env` files and variants while preserving `.env.example`.
- Added explanatory comments to the environment examples and updated README installation, execution, security, and API instructions.

No MongoDB schema changes or modifications to the user's existing application database were made.

## 3. Files modified

- `.gitignore`
- `README.md`
- `backend/.env.example`
- `backend/routes/favorites.js`
- `backend/routes/inquiries.js`
- `backend/routes/properties.js`
- `frontend/.env.example`
- `frontend/index.html`
- `frontend/src/context/AuthContext.jsx`
- `frontend/src/services/api.js`
- `frontend/src/pages/Home.jsx`
- `frontend/src/pages/Dashboard.jsx`
- `frontend/src/pages/MyFavorites.jsx`
- `frontend/src/pages/MyInquiries.jsx`
- `frontend/src/pages/MyProperties.jsx`
- `frontend/src/pages/ReceivedInquiries.jsx`
- `FINAL_PROJECT_REPORT.md`

The existing local `backend/.env` was preserved. Its variable names and JWT-secret length were checked without displaying any values.

## 4. Dependencies added

No dependencies were added or upgraded during this final audit. The backend already includes `helmet`, `express-rate-limit`, and `express-mongo-sanitize`; these were reviewed as part of the existing security configuration.

## 5. Security improvements

- Removed unnecessary owner email/phone fields from favorite-list responses.
- Prevented raw internal error messages from being returned for the affected 500 responses.
- Preserved valid sessions through transient backend errors and prevented incorrect logout after failed credential attempts.
- Confirmed existing protections: environment-based CORS allowlist, Helmet, MongoDB query sanitization, authentication rate limiting, JWT verification, password hashing, input/ObjectId validation, and owner/participant authorization checks.
- Confirmed demo seeding is opt-in and disabled in production.
- Expanded environment-file exclusions. No secret values were copied into source, this report, or test output.

## 6. Test results

| Check | Result | Notes |
|---|---|---|
| Workspace diagnostics | Pass | No diagnostics reported for frontend or backend source folders. |
| Backend syntax | Pass | `node --check` passed for all 14 backend JavaScript source files. |
| Frontend production build | Pass | `npm run build` succeeded; Vite transformed 114 modules. |
| Post-fix browser regressions | Pass | Session retained on simulated 503; retained after invalid login; Home retry recovered on the second request; simulated 401 cleared token/user and redirected to login. |
| Post-fix API regression | Pass | Isolated account/property/favorite flow succeeded; duplicate favorite was rejected; favorite owner response contained only `_id` and `name`. |
| Responsive layout | Pass (previous run) | Earlier browser checks found no horizontal overflow at 320, 768, and 1280 px. |
| Broader E2E coverage | Pass (previous run) | The 29-case manual/API test run is recorded in [TESTING-REPORT.md](./TESTING-REPORT.md). Those cases predate this final set of small audit fixes; targeted regressions above were rerun afterward. |
| Dependency audit | Findings remain | `npm audit` reported two critical backend findings and one high plus one moderate frontend finding. See section 7. |

The isolated audit backend/frontend used ports 5001/5174 and a dedicated local test database. That database was removed after testing; the existing application servers on ports 5000/5173 and their database were left untouched. The project does not define an automated `npm test` script.

## 7. Remaining limitations

### Dependency advisories — production blocker

The dependency audit ran against the installed lockfiles on 2026-12-16:

- **Backend:** two critical audit findings in the `mongoose@8.24.15` / `mongodb@6.20.0` dependency chain. npm reports the available fix as `mongoose@9.13.6`, a major-version upgrade.
- **Frontend:** one high and one moderate finding in `react-router-dom@6.30.6` / `react-router@6.30.6`. npm reports the available fix as `react-router-dom@7.18.7`, a major-version upgrade.

Major dependency upgrades were not applied blindly. They need a planned compatibility migration and a full regression run. Until resolved, do not deploy this dependency set to a public production service.

### Other limitations

- No automated unit/integration test runner is configured; the recorded E2E coverage is manual/API-based.
- Physical multi-image uploads, camera capture, external MongoDB, and production deployment were not fully exercised in this audit.
- Tests used local MongoDB only. Cloud credentials and production deployment settings were not available or required.
- This workspace is not a Git repository, so tracked-file status, commit history, and whether a previous commit contains environment files could not be verified. The `.gitignore` was updated, but check repository history before publishing.
- Documented demo accounts are for local demonstrations only; never use their public passwords in production.

## 8. Installation instructions

1. Install Node.js/npm and MongoDB. Start MongoDB locally or provision a development database.
2. From the project root, install both applications:

   ```powershell
   cd backend
   npm install
   cd ..\frontend
   npm install
   cd ..
   ```

3. Create local environment files:

   ```powershell
   Copy-Item backend\.env.example backend\.env
   Copy-Item frontend\.env.example frontend\.env
   ```

4. In `backend\.env`, set `MONGO_URI` and a unique `JWT_SECRET` of at least 32 characters. Keep `.env` private. Set `FRONTEND_URL` to the exact local/deployed frontend origin. Keep `SEED_DEMO_DATA=false` except for an intentional local demonstration.
5. In `frontend\.env`, keep `VITE_API_URL=/api` when using the Vite development proxy; set `VITE_BACKEND_URL` to the backend origin if it differs from `http://localhost:5000`.

The updated [README.md](./README.md) contains the same setup details and the current API overview.

## 9. Project execution commands

Start the backend in one terminal:

```powershell
cd backend
npm start
```

Start the frontend in a second terminal:

```powershell
cd frontend
npm run dev
```

Open `http://localhost:5173`.

Build the frontend for production:

```powershell
cd frontend
npm run build
```

## 10. Final submission checklist

- [x] Frontend production build succeeds.
- [x] Backend JavaScript syntax checks pass.
- [x] Environment examples and README setup instructions are present.
- [x] Environment files are excluded by `.gitignore` patterns.
- [x] Targeted auth, retry, and favorite-data regressions pass.
- [x] No changes were made to existing application-database records.
- [ ] Plan and validate major-version dependency upgrades to resolve npm audit findings.
- [ ] Add a repeatable automated test suite and wire it to a test command.
- [ ] Test camera capture and multiple physical image uploads on supported browsers/devices.
- [ ] Before public deployment, configure HTTPS, production CORS origins, managed secrets, MongoDB backups/access controls, and disable demo accounts.
- [ ] Verify Git status/history from the actual submission repository and ensure no `.env` or credentials are tracked.
