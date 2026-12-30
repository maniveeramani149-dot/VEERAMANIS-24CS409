# VotePulse — Online Voting and Polling System (MERN)

The application is organized as a React/Vite client and an Express/Mongoose API. Existing authentication, dashboard, and poll-management code is kept in `client/` and `server/`.

## Project structure

- `client/` — React, Vite, React Router, Tailwind CSS, Axios, Lucide React, and Framer Motion.
- `server/` — Express API, Mongoose models, authentication, middleware, and tests.
- `EXP 1` through `EXP 10` — experiment records and supporting materials.

## Setup

1. Install Node.js and npm.
2. Install dependencies from the project root: `npm install`, `npm --prefix client install`, and `npm --prefix server install`.
3. Copy `server/.env.example` to `server/.env`. Set `MONGODB_URI` and a private `JWT_SECRET` of at least 32 characters. Never commit `.env` files.
4. Start the API and client with `npm run dev`.
5. Open `http://127.0.0.1:5173/`.

The API listens on `http://127.0.0.1:5000`. `GET /api/health` checks the API process. `GET /api/health/database` reports the live Mongoose connection state and returns HTTP 503 when MongoDB is disconnected. Authentication and poll routes also return 503 until MongoDB is ready.

## Validation

Run `npm run build` for the client build and `npm --prefix server test` for the server's unit/security tests. Integration tests require an explicitly configured test database and are separate.

## Evidence and security

Do not claim screenshots or successful database access unless captured during execution. Keep database credentials, JWT secrets, admin passwords, and test database connection strings out of source control. `.env.example` contains placeholders only.
