# EstateHub End-to-End Testing Report

**Run date:** 2026-12-16  
**Environment:** Local frontend on port 5174, backend on port 5001, and an isolated local MongoDB test database. Existing application servers and browser session on ports 5173/5000 were not used or modified. Temporary test records were cleaned after the API run.

API cases below exercised the running frontend/backend integration through the backend HTTP endpoints. Browser cases are identified separately; no test credentials, tokens, or production secrets are included.

| Test case ID | Module | Input | Expected output | Actual output | Pass/Fail status |
|---|---|---|---|---|---|
| AUTH-REG-01 | Registration (browser) | Register a new user through the frontend. | Account created; user can proceed through the auth flow. | Temporary account persisted; subsequent login and dashboard checks succeeded. | Pass |
| AUTH-REG-02 | Registration (API) | Register an already-used email. | 4xx duplicate-email response. | 400, duplicate email rejected. | Pass |
| INPUT-AUTH-01 | Registration validation (API) | Register with malformed email. | 400 validation response. | 400, invalid email rejected. | Pass |
| AUTH-LOGIN-01 | Login (API) | Valid email and password. | 200; token returned; password omitted from response. | 200; token returned; password omitted. | Pass |
| AUTH-LOGIN-02 | Login (API/browser) | Incorrect password for a valid account. | Authentication rejected with a safe error. | 401 from API; frontend displayed an error. | Pass |
| AUTH-LOGOUT-01 | Logout (browser) | Log out from the isolated frontend session. | Navigate to logged-out state and clear local auth data. | Logout completed; token and user data were cleared from localStorage. | Pass |
| AUTH-PROFILE-01 | Authentication (API) | Request profile with a valid token. | 200; no password hash in response. | 200; password omitted. | Pass |
| AUTH-JWT-01 | JWT expiration (API) | Access protected endpoint with an expired JWT. | 401; protected request rejected. | 401, expired session rejected. | Pass |
| AUTH-JWT-02 | JWT expiration (browser) | Load dashboard with an expired token in the isolated origin. | Redirect to login and clear token and user state. | Redirected to `/login`; both localStorage entries were null. | Pass |
| AUTH-ACCESS-01 | Unauthorized access (API) | Request own listings without a token. | 401; no private data returned. | 401. | Pass |
| PROP-CREATE-01 | Add property (API) | Try creation without token, then create a valid property with 0 bedrooms/bathrooms and one image URL. | Unauthenticated request rejected; valid listing created with zero values retained. | 401 then 201; zero values retained. | Pass |
| INPUT-PROP-01 | Property validation (API) | Create with negative bedrooms and fractional bathrooms. | Both invalid values rejected with 400. | Both returned 400. | Pass |
| PROP-CREATE-02 | Add property (API) | Create apartment and deletion-fixture listings. | Both created successfully. | Both returned 201. | Pass |
| PROP-SEARCH-01 | Property search (API) | Search a unique test-title prefix. | Return the three matching public listings. | 200; three matching listings. | Pass |
| PROP-FILTER-01 | Property filtering (API) | Filter by Villa, Sale, and price 200000–400000. | Return only the matching villa. | 200; one matching listing. | Pass |
| PROP-DETAIL-01 | Property details (API) | Read a valid listing and request a malformed ObjectId. | Valid details return 200; malformed ID returns 400. | Valid request 200; malformed ID 400. | Pass |
| AUTH-ACCESS-02 | Public listing authorization (API) | Query public listings with an `owner` parameter. | Owner-query bypass denied. | 403. | Pass |
| PROP-EDIT-01 | Edit property/ownership (API) | Owner changes title and price; another user attempts an edit. | Owner update succeeds; other user's update is denied. | Owner 200 with changes; other user 403. | Pass |
| FAV-01 | Favorites (API) | Add favorite, add duplicate, list favorites, and remove favorite. | Add succeeds; duplicate rejected; list contains item; remove succeeds. | 201, 400, item listed, 200. | Pass |
| PROP-AVAILABLE-01 | Availability (API) | Mark listing unavailable; attempt to favorite and inquire. | Update succeeds; favorite and inquiry rejected. | Update 200; favorite and inquiry 400. | Pass |
| INQ-SEND-01 | Send inquiry (API) | Submit blank, overlong (1001-character), and valid messages. | Invalid messages rejected; valid inquiry created. | 400, 400, and 201. | Pass |
| INQ-LISTS-01 | Inquiry access (API) | Read sent/received inquiries; attempt duplicate; read as unrelated user. | Duplicate rejected; participants see inquiry; unrelated user sees none. | Duplicate 400; buyer and owner see it; unrelated user sees zero. | Pass |
| INQ-REPLY-01 | Reply/status (API) | Attempt unauthorized reply; participant replies; close inquiry; reply after closing. | Unauthorized reply denied; participant actions succeed; closed inquiry rejects replies. | 403; replies and close 200; reply after close 400. | Pass |
| PROP-DELETE-01 | Delete property/data consistency (API) | Other user attempts deletion; owner deletes a favorited/inquired listing. | Other user denied; owner deletes; details disappear; favorite removed; inquiry snapshot retained. | 403 then 200; details 404; favorite removed; inquiry history snapshot retained. | Pass |
| AUTH-PRIVATE-01 | Private listings (API) | Read a pending listing anonymously and as owner; query `/mine` as owner and another user. | Pending listing hidden publicly but visible to owner; `/mine` is user-scoped. | Public 404; owner 200; only owner sees the pending listing. | Pass |
| DASH-01 | Dashboard data (API/browser) | Load dashboard and request favorites, sent inquiries, own properties, and received inquiries. | Dashboard renders; each backing endpoint returns only the authorized user's data. | Dashboard rendered; all four endpoints returned 200 with scoped data. | Pass |
| INPUT-ID-01 | Invalid input (API) | Update using malformed property ID and set unsupported inquiry status. | Both requests return 400. | Both returned 400. | Pass |
| UI-MOBILE-01 | Mobile responsiveness (browser) | Browse properties at viewport widths 320, 768, and 1280 px. | No horizontal overflow. | No horizontal overflow at all three widths. | Pass |
| BUILD-01 | Production build | Run `npm run build` in `frontend`. | Vite production build completes successfully. | Build succeeded; 114 modules transformed. | Pass |

## Coverage notes

- The registration, logout, invalid-login, valid-login, and expired-session redirect paths were exercised in the browser. Property, favorites, inquiry, validation, and authorization workflows were tested against the isolated backend API; these were not all repeated through browser form interaction.
- No external/test MongoDB credentials were available or needed; local MongoDB was reachable and the test database was isolated.
- The expired-token browser check produced expected 401 responses while session restoration rejected the token; the browser then cleared auth data and redirected to login.
- Property image URL acceptance and image-list persistence were covered at API creation. Uploading multiple physical image files through the browser was not separately exercised.
- No live production deployment, external email delivery, or multi-device/session-concurrency test was performed.
