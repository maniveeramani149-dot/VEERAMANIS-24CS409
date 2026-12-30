# Experiment 1: Introduction to MERN Stack

## Aim
Establish and understand the VotePulse architecture using MongoDB, Express.js, React, and Node.js.

## Algorithm
1. Inspect the existing client, server, configuration, routes, and models.
2. Install dependencies from the project root, client, and server folders.
3. Configure `server/.env` from `server/.env.example` with a local MongoDB URI and a private JWT secret.
4. Start the Express API and Vite development server.
5. Open the landing page and check the API and MongoDB health endpoints.
6. Build the React client and run the existing server tests.

## Software Required
Node.js, npm, MongoDB (local or Atlas), Visual Studio Code, and a modern browser. Main packages include React, Vite, React Router, Axios, Tailwind CSS, Lucide React, Framer Motion, Express, and Mongoose.

## Program
The complete program is in `client/` and `server/`. Key files include `client/src/App.jsx`, `client/src/pages/HomePage.jsx`, `client/src/services/apiClient.js`, `server/server.js`, `server/app.js`, `server/config/env.js`, `server/config/database.js`, `server/routes/`, `server/controllers/`, and `server/models/`.

## Output
Expected checks after running the project:

- `GET http://127.0.0.1:5000/api/health` reports API status.
- `GET http://127.0.0.1:5000/api/health/database` reports `connected` only when Mongoose is connected; otherwise it returns HTTP 503.
- `http://127.0.0.1:5173/` displays the VotePulse public landing page.

Place genuine screenshots in `Output/` after executing these steps. No screenshots are included because none were captured during this run.

## Result
The existing project structure was retained and its MERN foundation was corrected. Execution results and database availability are recorded in `Output/EVIDENCE_STATUS.md`; do not treat expected output above as captured evidence.

## Run Commands
From the project root:

```powershell
npm install
npm --prefix client install
npm --prefix server install
Copy-Item server/.env.example server/.env
# Edit server/.env with a private JWT_SECRET and the intended MONGODB_URI
npm run dev
```

In another terminal, validate:

```powershell
Invoke-RestMethod http://127.0.0.1:5000/api/health
Invoke-RestMethod http://127.0.0.1:5000/api/health/database
npm run build
npm --prefix server test
```
