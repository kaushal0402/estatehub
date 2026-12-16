# Deploy EstateHub

Use [kaushal0402/estatehub](https://github.com/kaushal0402/estatehub) on `main`. Vercel serves the React app. The browser calls the Render API directly over HTTPS. Only the backend connects to MongoDB Atlas.

| Destination | Root | Install or build | Start or output |
| --- | --- | --- | --- |
| Vercel | `frontend` | `npm ci --include=dev`, then `npm run build` | `dist` |
| Render | `backend` | `npm ci --omit=dev && npm test` | `npm start` |
| Atlas | Dedicated production database | Create a database user and allow Render's outbound addresses | Connection held by Render |

The existing [GitHub Pages demo](https://kaushal0402.github.io/estatehub/) is a separate read-only site with fictional listings. Only its workflow uses `npm run build:pages`. Share the Vercel URL with production users.

## 1. Prepare GitHub and Atlas

1. Connect the GitHub repository to Render and Vercel. Select `main` as the production branch. Check the [full-stack build](https://github.com/kaushal0402/estatehub/actions/workflows/verify.yml) before promoting a release.
2. In Atlas, create or choose a cluster near the Render service. Use a separate database for production, for example `estatehub`. Select a backup policy and confirm you can restore data before opening registration.
3. In **Database Access**, create a dedicated database user with `readWrite` on the application database. Use a unique generated password. Keep the database user separate from the account used to sign in to Atlas.
4. In **Connect → Drivers → Node.js**, copy the Atlas connection string into a private configuration field. Include the database name between the hostname slash and the query string. Percent-encode special characters in the username and password. Keep Atlas TLS settings enabled.
5. Under **Network Access**, allow the Render outbound ranges obtained in step 2 below. For a one-time local ping, allow your current public IP temporarily and remove the entry afterward. Keep unrestricted network access disabled.

See [MongoDB's Atlas connection guide](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/) and [Render's outbound IP instructions](https://render.com/docs/outbound-ip-addresses).

### Optional read-only Atlas check

From an allowed computer, put only `MONGO_URI` in the ignored `backend/.env.atlas.local` using a private editor. This file is used by the checker only. An existing process environment variable takes priority, followed by the check file and then the normal backend `.env`. Keep local development pointed at local MongoDB.

```powershell
cd backend
npm ci --omit=dev
npm run check:atlas
```

The check uses the database driver to connect and ping. It does not start Express, create collections, seed listings or run migrations. It exits unsuccessfully for a missing URI, a non-Atlas host, or a failed connection. A successful local ping verifies connectivity from that computer. Use Render's health check to confirm the deployed service can also reach Atlas.

## 2. Create the Render web service

Select **New → Blueprint** in Render, connect the repository and select the root [render.yaml](./render.yaml). Review the region and instance price before applying. The Blueprint leaves the plan unspecified, so Render's default for a new web service can incur charges. Choose an appropriate always-on plan for production. No plan is purchased by committing this file.

| Render environment variable | Configuration |
| --- | --- |
| `MONGO_URI` | Enter the private Atlas connection string at Blueprint creation. Never put it in the YAML file. |
| `FRONTEND_URL` | Enter the exact Vercel origin, e.g. `https://your-app.vercel.app`. No trailing path, wildcards, query strings or fragments. Multiple approved origins may be comma-separated. |
| `JWT_SECRET` | Render generates a private value on first creation. Keep it stable across deployments. Manual services need a randomly generated value of at least 32 characters. |
| `NODE_ENV` | `production` |
| `NODE_VERSION` | `24.24.0`, the version tested locally |
| `SEED_DEMO_DATA` | `false`. Production also skips the seeder in code. |
| `PORT` | Supplied by Render. Express listens on all interfaces at that port. |

If Vercel has not yet assigned an origin, use `https://pending.invalid` temporarily for `FRONTEND_URL` so no live browser origin is approved. Replace it immediately after step 3. Do not substitute an unverified Vercel project name.

1. After service creation open **Connect → Outbound**, copy every listed range into the Atlas IP access list and wait for the entries to become active. Retry the Render deployment if its first connection attempt failed.
2. Verify the health check path is `/health`. The service connects to MongoDB before listening. Health returns HTTP 200 with `{"ok":true}` when a database ping succeeds and 503 if the running service loses connectivity.
3. Copy the assigned public Render HTTPS origin. Open `/api/properties?limit=1` on that origin. An empty array is valid for a new database.
4. For changes to `MONGO_URI` or `FRONTEND_URL` on an existing service, edit **Environment** in Render and redeploy. The Blueprint's `sync: false` entries prompt during initial creation.

The existing startup migration updates legacy property purposes from `Buy/Sale` to `Sale`. Review and back up any existing database before connecting it. Use an empty production database unless you have reviewed the records for import. Disabling seeding does not remove previously created demo records.

For a manually created service, use the root and commands above and enter the same settings. See [Blueprint fields and secret settings](https://render.com/docs/blueprint-spec), [web service port binding](https://render.com/docs/web-services) and [health checks](https://render.com/docs/health-checks).

## 3. Deploy the Vercel frontend

1. In **Add New → Project**, import the GitHub repository. Set **Root Directory** to `frontend`, choose **Vite**, and use Node.js 24.x. The [Vercel configuration](./frontend/vercel.json) supplies the install, build, output and React Router rewrite settings.
2. In **Environment Variables**, set `VITE_API_URL` for **Production** to the actual Render HTTPS origin with `/api` appended. For example, replace `your-service` in `https://your-service.onrender.com/api`. Do not put any database URI, private key, user password or JWT secret in Vercel frontend variables.
3. Deploy. Copy the actual production origin, including `https://`. In Render set `FRONTEND_URL` to that origin and redeploy the backend. Add an owned custom domain separately if both domains will be used.
4. Refresh `/login`, `/register`, `/properties` and a property detail URL directly. The rewrite loads the SPA. API traffic should go to the Render hostname and return JSON.
5. Set a separate `VITE_API_URL` for Vercel previews if you enable them, preferably backed by staging data. Add each approved preview origin to the staging API. A production-only Vercel variable will not configure preview builds.

Vite embeds public settings at build time. After changing the API origin, redeploy the frontend. A missing URL, localhost, or an unexpected path fails the production build. An origin alone or a trailing slash is normalized to one `/api` suffix. See [Vite environment variables](https://vite.dev/guide/env-and-mode) and [Vercel's Vite SPA guidance](https://vercel.com/docs/frameworks/frontend/vite).

## 4. Verify the release

From the project root, use Node.js 24 and a local MongoDB instance. Stop any local development servers before running clean installs in the same checkout.

```powershell
npm --prefix backend ci --omit=dev
npm --prefix backend test
npm --prefix backend run test:integration
npm --prefix frontend ci --include=dev
npm --prefix frontend test
```

The integration suite creates and removes a unique database on loopback port 27017. Set `ESTATEHUB_TEST_PORT` for a different local port. It overrides the application's database URI and does not write to Atlas. To build the production client locally, set the actual public API URL in the ignored `frontend/.env.production.local` file, then run `npm --prefix frontend run build`. For everyday development, use `npm --prefix backend start` and `npm --prefix frontend run dev`. Vite proxies `/api` locally.

### Results recorded during preparation

| Check | Result |
| --- | --- |
| Existing tests before changes | 4 passed |
| Clean Node 24 installs and current suites | Backend 5 passed, frontend 4 passed, integration 7 passed including the parent suite |
| MongoDB integration | Passed with local standalone MongoDB and an isolated single-node replica set, including transaction-based deletion, favorite cleanup and retained inquiry history |
| React component checks against local Express | Passed registration to dashboard, refresh, logout, wrong-email error, login and the Room selector. The separate demo also passed search and detail navigation. |
| Build checks | Both production and Pages builds passed. A reserved HTTPS test origin was used only for a discarded build. No demo dataset or demo login was present in that production bundle. |
| Config checks | Both deployment files passed provider schema checks. The production build rejected missing and loopback API settings. The server refused a missing production database URI. |
| Hosted checks | Atlas ping, Vercel deep links, deployed CORS, camera permissions and Render-to-Atlas connectivity require the actual configured services. |

### Go-live checklist

- [ ] Confirm the intended GitHub commit is deployed to both platforms and the full-stack workflow is green.
- [ ] Confirm the dedicated Atlas user, IP access list, backups, database name and successful ping. Verify `/health` on Render and a real read and write from the application.
- [ ] Confirm only approved origins work, the production client calls Render and private settings exist only on the backend. Keep the Pages demo separate.
- [ ] Check direct links, sign-up, sign-in, failed login, dashboard refresh and logout on the Vercel domain.
- [ ] With two authorized accounts, publish a real listing, edit it, filter by type, favorite it, send an inquiry, reply and update status. Verify deletion and retained conversation history in staging.
- [ ] Test gallery upload, photo removal, image URLs, camera and location permissions on an HTTPS device. Verify images after refresh and redeployment.
- [ ] Confirm monitoring, rollback ownership and expected provider charges before accepting real traffic.

## Operations and troubleshooting

- **401 or repeated login** — Keep one stable signing secret for the service. Rotation invalidates existing sessions. The existing bearer-token design stores the session in browser local storage and expires tokens after 30 days. Avoid untrusted scripts on the app origin and keep browser logs private.
- **CORS or network failure** — Match the browser origin exactly in `FRONTEND_URL`. Check the deployed API URL and rebuild the frontend if it changed. Express trusts one proxy hop on Render. Recheck the proxy configuration before adding a separate reverse proxy. See [Express proxy guidance](https://expressjs.com/en/guide/behind-proxies/).
- **Database startup failure** — Check the secret privately, including its database name and encoded password. Confirm the database user and outbound IP ranges, then retry. Do not share a connection string or request headers in tickets.
- **Images** — The app accepts up to five photos. The browser compresses uploads to JPEG. The API limits individual decoded images to 1.2 MiB and JSON bodies to 10 MiB. Image data lives in MongoDB, so no Render disk is required. Prefer HTTPS for linked images. Monitor database storage and response sizes as listings grow.
- **Rollback** — Restore the previous Vercel deployment and the compatible Render release. Check both environment settings separately. A code rollback does not reverse database writes. Use the approved Atlas restore procedure if data recovery is necessary.

## Files changed for this deployment

| File | Purpose |
| --- | --- |
| `.gitignore` | Excludes local Vercel metadata and key files alongside existing private environment exclusions. |
| `.github/workflows/verify.yml` | Runs Linux builds and integration tests on a disposable MongoDB service. It publishes no app or credentials. |
| `render.yaml` | Defines the API service, build, startup, health check and environment inputs. |
| `backend/.env.example` | Documents local defaults and leaves the private signing value empty. |
| `backend/package.json` | Adds test and Atlas commands, marks the package private and updates Mongoose to 9. |
| `backend/package-lock.json` | Pins the updated database driver and dependency tree for reproducible installs. |
| `backend/config/environment.js` | Separates local defaults from required production settings and parses exact origins. |
| `backend/config/db.js` | Bounds connection time, pings the database and omits sensitive connection details from errors. |
| `backend/config/jwt.js` | Rejects the old placeholder and explicitly selects HS256 for signing and verification. |
| `backend/middleware/auth.js` | Distinguishes failed authentication from a temporary account lookup failure. |
| `backend/server.js` | Configures Render, CORS, readiness, private response caching, clean shutdown, startup guards and testable startup. |
| `backend/routes/auth.js` | Logs error classes without dumping authentication error objects. |
| `backend/routes/favorites.js` | Keeps raw database errors out of favorite logs. |
| `backend/routes/inquiries.js` | Limits logging and avoids echoing raw validation exceptions. |
| `backend/routes/properties.js` | Fetches just the first image for listing cards and limits error details. Full galleries remain available on detail and edit routes. |
| `backend/scripts/check-atlas.js` | Provides a separate read-only Atlas connectivity check. |
| `backend/test/auth-email.test.js` | Uses current asynchronous Mongoose validation. |
| `backend/test/config.test.js` | Tests deployment settings, JWT expiry and signing configuration. |
| `backend/integration/flows.js` | Exercises the real HTTP API, images and two-account workflows using a temporary local database. |
| `frontend/.env.example` | Documents the public API URL and the local proxy separately. |
| `frontend/package.json` | Adds the test command and upgrades React Router to 7. |
| `frontend/package-lock.json` | Pins the router and dependencies. |
| `frontend/config/apiUrl.js` | Validates and normalizes the production API URL. |
| `frontend/vite.config.js` | Validates build inputs, keeps the proxy local and strips console logs from builds. |
| `frontend/vercel.json` | Specifies the Vite install, build, output directory and SPA fallback. |
| `frontend/src/App.jsx` | Uses the current router defaults while retaining the original route structure. |
| `frontend/src/context/AuthContext.jsx` | Prevents incomplete API replies from creating a session. |
| `frontend/src/pages/Login.jsx` | Keeps local demo autofill buttons out of the production build. |
| `frontend/src/services/api.js` | Uses the configured base URL and loads sample data only in Pages mode. |
| `frontend/test/apiUrl.test.js` | Covers valid URL normalization and rejected production settings. |
| `README.md` | Links this guide and updates build, dependency and test instructions. |
| `DEPLOYMENT.md` | Records setup, verification, release decisions and remaining checks. |
