# EXPERIMENT 06

## Title
Connecting Frontend with Backend — Full-Stack VotePulse Application

## Aim
Connect the existing React application to Express and MongoDB through cookie-aware Axios services and verify authentication, poll, and candidate workflows end to end at the HTTP/API layer.

## Algorithm
1. Start the React/Vite client and the Express API.
2. Send client API requests through the configured same-origin `/api` Vite proxy; include cookies for authentication.
3. Register a voter, log in, reload the current profile, and retrieve accessible polls.
4. Log in as an administrator and create a poll.
5. Retrieve and update the poll, then create, retrieve, update, and delete a candidate using the nested poll/candidate routes.
6. Delete the poll after its candidate is removed, log out, and confirm a protected request without a session is rejected.
7. Persist and verify records through Mongoose in the dedicated `votepulse_test` database; clean up only records created by the integration test.
8. Run client/server tests, integration tests, a production build, and live startup/HTTP checks.

## Software Required
Node.js, npm, React, Vite, Axios, Express.js, MongoDB, Mongoose, and a modern web browser.

## Program
Relevant files:

- `client/src/services/apiClient.js` — `/api` base URL, credentialed requests, and response handling.
- `client/vite.config.js` — development proxy from `/api` to Express.
- `client/src/context/AuthContext.jsx` — registration, login, profile refresh, logout, and session state.
- `client/src/services/pollService.js` and `candidateService.js` — poll and nested candidate requests.
- `client/src/pages/PollManagementPage.jsx`, `PollFormPage.jsx`, and `CandidateManagementPage.jsx` — API-backed UI workflows.
- `server/app.js` and `server/config/env.js` — CORS, API mounting, and environment configuration.
- `server/routes/`, `server/controllers/`, and `server/models/` — authenticated endpoints and MongoDB persistence.
- `server/tests/fullstack.integration.test.js` — combined auth, poll, candidate, persistence, logout, and access-denial workflow against the isolated test database.

## Output
Checks performed on 2026-12-30:

- `npm --prefix client test`: 5 passed, 0 failed.
- `npm --prefix server test`: 9 passed, 0 failed, 3 integration tests skipped by the default non-integration command.
- `npm --prefix server run test:integration`: 10 passed, 0 failed, 0 skipped. Integration tests used `votepulse_test`, and cleanup was restricted to IDs created by those tests.
- `npm run build`: passed.
- `npm run dev`: Vite and Express started; MongoDB connected.
- Through Vite, `/`, API/client source modules, `/api/health`, and `/api/health/database` returned HTTP 200. `/api/polls` without a session returned HTTP 401.
- The combined workflow verified CORS credential headers, voter registration/login/profile/poll access, administrator login and poll/candidate mutations, MongoDB persistence, logout cookie clearing, and protected access rejection without a cookie.

No browser-driven interaction, browser-console inspection, or genuine screenshots were captured. The HTTP/API workflow verifies backend integration and persistence, not visual behavior.

## Result
React services communicate with the authenticated Express API through the Vite proxy, and tested poll and candidate changes persist in MongoDB. Authentication and administrator authorization remained active throughout the workflow. No voting/ballot workflow is claimed.

## Date of Submission
30/12/2026

## Rubrics

| Assessment item | Evidence |
| --- | --- |
| React/API communication | Vite `/api` proxy and live health/module HTTP checks |
| Authentication integration | Combined registration, login, profile, logout, and unauthorized request workflow |
| Poll and candidate integration | Combined create, retrieve, update, delete workflow using existing nested endpoints |
| Persistence and security | MongoDB document assertions, role checks, cookie/CORS assertions, test-only database guard |
| Verification and evidence | Client tests, server tests, integration suite, production build; screenshot limitation documented |
