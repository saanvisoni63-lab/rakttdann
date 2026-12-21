# BloodBridge

A full-stack blood donor finder platform. BloodBridge connects requesters with verified volunteer donors while keeping personal contact information consent-gated and hidden from public views.

The stack is **MERN** (MongoDB, Express, React, Node.js) with a Vite frontend, JWT authentication, bcrypt password hashing, Mongoose validation/indexes, and a polished red-and-white responsive UI built with Framer Motion, Lucide icons, and custom CSS.

## Features

- **Public donor search** by blood group, availability, and 6-digit PIN code — contact details are never returned in public results.
- **Account system** with role-based access (`donor`, `requester`, `admin`), protected routes, password strength feedback, and password reset by email token.
- **Donor profiles** with explicit consent declaration, revocable `contactConsent`, availability toggle, and admin verification.
- **Blood requests** with hospital details, urgency levels, unique tracking IDs (`BB-YYYY-XXXXXX`), status history, and public tracking that hides contact data.
- **Dashboards** with real MongoDB aggregations, notifications, profile editing, and request status updates.
- **Admin console** with platform metrics, moderation tables, donor verification, request flagging, user management, and CSV exports.
- **Contact form** persisted to MongoDB.
- **Security** — Helmet security headers, CORS allow-list, rate limiting, NoSQL operator sanitization, `express-validator` checks, hashed passwords, and JWT auth.
- **Accessibility & polish** — keyboard-friendly controls, ARIA labels, responsive layouts, reduced-motion support, toasts, and page transitions.
- **Self-contained imagery** — all photos are stored locally in `client/public/images/`, no external image CDN at runtime.

## Tech stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, Vite 6, React Router 7, Framer Motion, Lucide React, react-hot-toast, Axios |
| Backend | Node.js 18+, Express 4, Mongoose 8, JWT, bcryptjs, express-validator, Helmet, CORS, Nodemailer |
| Database | MongoDB Atlas (production) or a persistent local `mongod` via `mongodb-memory-server` (development) |
| Tooling | concurrently, nodemon, npm workspaces-style scripts |

## Prerequisites

- Node.js **18 or newer** and npm.
- A MongoDB Atlas account for production, **or** nothing at all for local development (the bundled local MongoDB binary is downloaded automatically on first run).
- Optional: SMTP credentials for real password reset emails. Without SMTP, reset tokens are printed to the server console in development.

## Quick start

### Clone the repository

```bash
git clone https://github.com/saanvisoni63-lab/rakttdann.git
```

### Install and run locally

```bash
# Install the root, API, and web-app dependencies
npm run install:all

# Create local environment files from the committed examples
cp server/.env.example server/.env
cp client/.env.example client/.env

# Start the API and web app
npm run dev
```

The web app opens at **http://localhost:5174** and the API runs at **http://localhost:5001/api** (health check: http://localhost:5001/health).

The example server config uses a local MongoDB instance, so Atlas is not needed for local development. Although the option is named `USE_IN_MEMORY_DB`, the local MongoDB data is persisted on disk in `server/.tmp/mongo-data/` and survives restarts. A fresh clone starts with an empty database.

### MongoDB Atlas configuration

The API is currently configured to use MongoDB Atlas:

- Cluster: `cluster0.hapdz24.mongodb.net`
- Database: `bloodbridge`
- Database user: `saanvisoni_db_user`
- Local fallback: disabled with `USE_IN_MEMORY_DB=false`

Keep the Atlas password in `server/.env` only. Do not add it to this README, commit it to Git, or paste it into source files:

```dotenv
MONGO_URI=mongodb+srv://saanvisoni_db_user:<URL_ENCODED_PASSWORD>@cluster0.hapdz24.mongodb.net/bloodbridge?retryWrites=true&w=majority
USE_IN_MEMORY_DB=false
```

URL-encode reserved characters in the password before placing it in `MONGO_URI`. The Atlas cluster must also allow the API server's IP address under **Network Access**.

### Accounts and roles

- Register a normal requester from **Register** (`/register`), or complete **Become a Donor** (`/register-donor`) to create a donor account and profile. Account and profile data are saved to MongoDB.
- Admins use the same **Log in** page. After successful login, an admin is sent to `/admin`; regular users go to `/dashboard`.
- Public registration cannot grant the `admin` role. Admin accounts must be provisioned by an administrator/deployment process. For a fresh local demo database, the seed script creates a demo admin using `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `server/.env` (the example values are for local development only).

> **Important:** `npm run seed` is destructive to demo data: it clears existing users, donors, blood requests, and notifications before recreating sample records. Do not run it on a database with data you want to keep.

### Optional demo data

Only on a fresh local database, run:

```bash
npm run seed
```

Demo accounts:

| Role | Email | Password |
| --- | --- | --- |
| Admin | Value of `ADMIN_EMAIL` | Value of `ADMIN_PASSWORD` |
| Donor | `aarav.sharma@example.in` | `Donor@123` |
| Requester | `rahul.bhatt@example.in` | `Requester@123` |

Demo credentials must never be used in a shared or public deployment. Set strong unique values in the server environment and provision production admins securely.

## Environment configuration

### `server/.env`

| Variable | Description |
| --- | --- |
| `PORT` | API port (default `5001` locally). |
| `NODE_ENV` | `development` or `production`. |
| `MONGO_URI` | MongoDB Atlas connection string for a hosted database. The configured cluster is `cluster0.hapdz24.mongodb.net`, using the `bloodbridge` database. |
| `USE_IN_MEMORY_DB` | `true` uses local MongoDB with persistent storage in `server/.tmp/mongo-data`; set to `false` for the configured Atlas database. |
| `JWT_SECRET` | Long random string used to sign access tokens. Generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. |
| `JWT_EXPIRES` | Token lifetime, e.g. `7d`. |
| `RESET_TOKEN_EXPIRES_MINUTES` | Password reset token TTL (default `30`). |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Credentials created by `npm run seed`. |
| `CLIENT_URL` | Frontend origin allowed by CORS in production. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Optional email delivery for password reset. |

### `client/.env`

| Variable | Description |
| --- | --- |
| `VITE_API_URL` | API base URL, e.g. `http://localhost:5001/api` locally or `https://api.example.com/api` in production. |

## npm scripts

Run these from the repository root:

| Script | What it does |
| --- | --- |
| `npm run install:all` | Installs dependencies for root, server, and client. |
| `npm run dev` | Starts API and Vite dev server concurrently. |
| `npm run dev:server` | API only, with nodemon. |
| `npm run dev:client` | Frontend only. |
| `npm run build` | Production build of the client into `client/dist`. |
| `npm run preview` | Serve the production build locally. |
| `npm run start` | Start the API in production mode. |
| `npm run seed` | Populate demo donors, requesters, requests and admin. |

Run from `server/`:

| Script | What it does |
| --- | --- |
| `npm run dev` | Nodemon API. |
| `npm run start` | Node API. |
| `npm run seed` | Seed demo data. |
| `bash test/smoke.sh` | End-to-end API smoke test (server must already be running). |

## Verification

A smoke test exercises registration, login, authorization, donor search, request creation/tracking, admin endpoints, password reset, and the contact form:

```bash
# Terminal 1
npm run dev:server

# Terminal 2
bash server/test/smoke.sh
```

The current suite reports 40 checks. It writes test data (including a `Smoke Tester` requester, a request, a testimonial, and a contact message) into the configured database and does not automatically remove those records. Run it only against a development/test database, never production.

The production frontend build is verified with:

```bash
npm run build
```

## Project structure

```text
.
├── client/                 # React + Vite frontend
│   ├── public/images/      # Locally hosted photography and favicon
│   └── src/
│       ├── components/     # Reusable UI primitives
│       ├── context/        # Auth provider
│       ├── hooks/          # Debounce helper
│       ├── pages/          # Route components
│       ├── services/api.js # Axios client and endpoint wrappers
│       ├── styles/         # Design system CSS
│       ├── App.jsx         # Routes, transitions, toaster
│       └── main.jsx        # Entry point
├── server/                 # Express REST API
│   ├── config/db.js        # Atlas/local MongoDB connection
│   ├── controllers/        # Route business logic
│   ├── middleware/         # Auth, validation, error handling
│   ├── models/             # Mongoose schemas and indexes
│   ├── routes/             # Express routers
│   ├── seed/seed.js        # Demo data generator
│   ├── test/smoke.sh       # End-to-end API smoke test
│   ├── utils/              # Errors, email, IDs, helpers
│   ├── validators/         # express-validator chains
│   └── server.js           # App entry point
├── docs/                   # API, deployment, and Atlas setup guides
└── package.json            # Root scripts
```

## Documentation

- [REST API reference](docs/API.md)
- [Deployment guide (Render + Vercel)](docs/DEPLOYMENT.md)
- [MongoDB Atlas setup](docs/MONGODB-ATLAS.md)

## Privacy notes

- Public donor search returns only non-sensitive fields: name, blood group, city, state, availability, verification status, and donation count.
- Phone, email, and address are excluded from public queries via Mongoose `select: false` and explicit projection.
- Contact details are returned only to authenticated users **and only when the donor has set `contactConsent: true`**.
- Public request tracking deliberately omits `contactPerson` and `contactNumber`.
- Passwords are hashed with bcrypt (cost 12). No plaintext passwords are stored or logged.
- `.env` files are ignored by Git. Only `.env.example` files are committed.

## License

Provided as-is for demonstration and development. Review security, email, and data-retention settings before deploying for real-world use.
# rakttdann
