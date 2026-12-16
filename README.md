# Online Property Listing and Management System (EstateHub)

[Deploy the full application](./DEPLOYMENT.md) · [Open the sample demo](https://kaushal0402.github.io/estatehub/) · [Browse sample rooms](https://kaushal0402.github.io/estatehub/#/properties?propertyType=Room)

The GitHub Pages demo includes fictional listings, search, filters and property details. Run the full app locally for registration, login, property management, favorites and inquiries. The demo does not connect to MongoDB or collect account information.

A beginner-friendly academic real estate listing and management application built with the **MERN Stack** (MongoDB, Express.js, React.js with Vite, and Node.js).

---

## 🌟 Key Features

### Unified User Account
- **Browse & Search**: Search listings by location, city, or title.
- **Manage Properties**: Add, edit, delete, and change availability for your own listings.
- **Inquiries**: Send inquiries about other users' properties and respond to inquiries on your own listings.
- **Favorites**: Save properties and view them from your dashboard.
- **Single Dashboard**: "As Buyer" and "As Seller" sections are available to every signed-in user.

---

## 🛠️ Technologies Used

- **Frontend**:
  - React.js (Vite)
- React Router DOM (v7)
  - Axios (with JWT interceptors)
  - Bootstrap 5 & Bootstrap Icons
  - Custom White & Green Modern Real Estate theme
- **Backend**:
  - Node.js & Express.js
  - RESTful APIs
  - Environment-based CORS, Helmet, rate limiting, and MongoDB input sanitization
  - Dotenv environment configuration
- **Database**:
  - MongoDB & Mongoose
- **Authentication**:
  - JSON Web Tokens (JWT)
  - bcryptjs Password Hashing
  - JWT authentication middleware

---

## 📁 Project Folder Structure

```
Online Property Listing and Management System/
├── backend/
│   ├── config/
│   │   ├── db.js                 # MongoDB Mongoose connection
│   │   └── jwt.js                # Shared JWT signing and verification
│   ├── middleware/
│   │   └── auth.js               # JWT authentication
│   ├── models/
│   │   ├── User.js               # Role-neutral user model
│   │   ├── Property.js           # Property model
│   │   ├── Inquiry.js            # Sent and received property inquiries
│   │   └── Favorite.js           # Saved wishlist properties
│   ├── routes/
│   │   ├── auth.js               # Register, Login, Profile
│   │   ├── properties.js         # Public search and authenticated property CRUD
│   │   ├── inquiries.js          # Sent and received inquiries
│   │   ├── favorites.js          # Favorite properties
│   ├── .env.example              # Required backend environment variables
│   ├── package.json
│   └── server.js                 # Express server and optional demo seeder
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── Navbar.jsx        # Responsive navigation
    │   │   ├── Footer.jsx        # Professional footer
    │   │   ├── ProtectedRoute.jsx# Login-required route guard
    │   │   └── PropertyCard.jsx  # Reusable property card with wishlist
    │   ├── context/
    │   │   └── AuthContext.jsx   # Global user state & login/logout
    │   ├── pages/
    │   │   ├── Home.jsx
    │   │   ├── Login.jsx
    │   │   ├── Register.jsx
    │   │   ├── Dashboard.jsx
    │   │   ├── PropertyList.jsx
    │   │   ├── PropertyDetails.jsx
    │   │   ├── MyInquiries.jsx
    │   │   ├── MyFavorites.jsx
    │   │   ├── AddProperty.jsx
    │   │   ├── MyProperties.jsx
    │   │   ├── EditProperty.jsx
    │   │   ├── ReceivedInquiries.jsx
    │   ├── services/
    │   │   └── api.js            # Axios client with auth interceptor
    │   ├── App.jsx               # Route mappings
    │   ├── index.css             # White & green custom styling
    │   └── main.jsx              # React DOM entry point
    ├── index.html
    ├── package.json
    └── vite.config.js
```

---

## 🔑 Optional Demo Data (For Local Demonstrations)

Demo accounts and sample listings are opt-in. Seeding is disabled by default and is always disabled when `NODE_ENV=production`.
To generate demo data for a local college project demonstration, set this in `backend/.env`:

```env
SEED_DEMO_DATA=true
```

Restart the backend after changing the setting. Seeding runs only after a successful MongoDB connection. It checks for existing demo accounts and sample properties, so restarting the server does not create duplicates. Set `SEED_DEMO_DATA=false` to disable seeding.

When enabled outside production, the backend provisions these demo accounts:

| Account | Email | Password | Access Level |
|---|---|---|---|
| **Demo User 1** | `demo1@property.com` | `demo123` | Sample listings, favorites, and inquiries |
| **Demo User 2** | `demo2@property.com` | `demo456` | Browse, favorite, and inquire about listings |

*Both demo accounts are regular users: each can browse, save, inquire, and manage their own properties.*

---

## 🚀 How to Run the Application

### 1. Use Node.js 24 and start MongoDB
Make sure MongoDB is running on your machine (default port: `27017`):
```bash
mongod
```

### 2. Install dependencies and configure environment

From the project root, install each app's dependencies:

```powershell
cd backend
npm install
cd ..\frontend
npm install
cd ..
```

Create local environment files from the examples:

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

Edit `backend\.env` and set `MONGO_URI` to your MongoDB database and `JWT_SECRET` to a unique random value of at least 32 characters. To generate a random secret with Node.js:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Keep `.env` files private and do not commit them. `FRONTEND_URL` is a comma-separated allowlist of exact browser origins. `SEED_DEMO_DATA` defaults to `false`; demo seeding is disabled in production regardless of this setting. The frontend defaults to the Vite `/api` proxy; `VITE_BACKEND_URL` controls the proxy target during development.

### 3. Start the Backend Server

Open a terminal in the project root:
```bash
cd backend
npm start
```
The server connects to MongoDB before listening on `http://localhost:5000`.

### 4. Start the Frontend Application
Open a second terminal:
```bash
cd frontend
npm run dev
```
Open your browser and navigate to:
```
http://localhost:5173
```

### 5. Build and test

Set `VITE_API_URL` to the public Render HTTPS address ending in `/api` in Vercel or the ignored `frontend/.env.production.local` file. From `frontend`, run:

```bash
cd frontend
npm test
npm run build
```

In `backend`, run `npm test` for configuration and authentication checks and `npm run test:integration` for the API suite against an isolated local database. The [deployment guide](./DEPLOYMENT.md) covers Atlas verification and the production checklist. [TESTING-REPORT.md](./TESTING-REPORT.md) records an earlier test run.

### GitHub Pages demo

The [Pages workflow](./.github/workflows/pages.yml) tests and publishes the demo on pushes to `main`. Run `npm run build:pages` from `frontend` to build the same bundle for `/estatehub/`. The demo uses hash links so that a shared listing URL also works after a refresh. The standard `npm run build` keeps the API-backed application and its normal routes.

## Security and configuration notes

- Never place MongoDB credentials or JWT secrets in frontend variables; Vite variables are public in the built client.
- Change the publicly documented demo passwords before using demo accounts on a shared development database. Demo seeding is opt-in and disabled in production.
- Public property listings are restricted to approved listings. Private listing and inquiry actions require authentication and ownership/participant checks.
- Use HTTPS, managed secrets and a dedicated production database. The earlier project report describes the previous dependency versions. See [DEPLOYMENT.md](./DEPLOYMENT.md) for the current setup.

---

## 📡 REST API Reference

### Authentication (`/api/auth`)
- `POST /api/auth/register` - Register a new user.
- `POST /api/auth/login` - Authenticate user & receive JWT token.
- `GET /api/auth/profile` - Get logged-in user profile (`Private`).

### Properties (`/api/properties`)
- `GET /api/properties` - Browse properties with search/filters (`Public`).
- `GET /api/properties/mine` - Retrieve the authenticated user's own listings (`Private`).
- `GET /api/properties/:id` - Get detailed information for a single property (`Public`).
- `POST /api/properties` - Create and immediately publish a property listing (`Private`).
- `PUT /api/properties/:id` - Update property details & availability (property owner only).
- `DELETE /api/properties/:id` - Delete property listing (property owner only).

### Inquiries (`/api/inquiries`)
- `POST /api/inquiries` - Submit an inquiry for another user's property (`Private`; own-property inquiries are blocked).
- `GET /api/inquiries/my` - View inquiries sent by the logged-in user (`Private`).
- `GET /api/inquiries/received` - View inquiries on the logged-in user's properties (`Private`).
- `POST /api/inquiries/:id/replies` - Reply to an inquiry as one of its participants (`Private`).
- `PUT /api/inquiries/:id` - Update an inquiry on the logged-in user's property (`Pending`, `Contacted`, or `Closed`).

### Favorites (`/api/favorites`)
- `POST /api/favorites/:propertyId` - Add another user's property to favorites (`Private`; own-property favorites are blocked).
- `GET /api/favorites` - Retrieve favorites of the logged-in user (`Private`).
- `DELETE /api/favorites/:propertyId` - Remove a favorite (`Private`).

