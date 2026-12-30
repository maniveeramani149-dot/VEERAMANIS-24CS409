# Experiment 7 – Real-Time Web Application Using WebSockets

## Title

Real-time poll updates in VotePulse using Socket.IO.

## Aim

To integrate authenticated WebSocket communication into the existing MERN application so signed-in VotePulse users receive poll creation, update, and deletion notifications without replacing the existing REST API.

## Algorithm

1. Start the existing Express application on an HTTP server and attach Socket.IO at `/api/socket.io`.
2. Read the existing HTTP-only `votepulse_token` cookie during the socket handshake. Verify JWT signature, issuer, audience, and expiry using the existing authentication configuration.
3. Load the user from MongoDB and reject the connection if the account is missing, inactive, or its current role no longer matches the token.
4. Join authenticated sockets to the poll-update audience. Do not register client-to-server poll mutation handlers.
5. Keep poll creation, update, and deletion behind the existing administrator-protected Express routes.
6. After each successful MongoDB mutation, publish one event with a minimal public poll projection. Publish no event when validation, authorization, or persistence fails.
7. In React, connect only while an authenticated user is present, show the connection state, and remove event handlers and close the socket when the session ends.
8. On a poll event, re-fetch the database-backed poll list through the existing Axios service so the UI remains authoritative and does not append duplicate rows.
9. Verify unauthenticated rejection and create/update/delete broadcasts to multiple authenticated clients using the isolated `votepulse_test` database.

## Software Required

- Node.js and npm
- React, Vite, Express, and MongoDB/Mongoose from the existing VotePulse project
- Socket.IO 4 (server and browser client)
- Existing JWT cookie authentication
- Dedicated MongoDB database named `votepulse_test` for destructive integration tests

## Program

The implementation is integrated into the existing project. Selected source files are copied under `Source Code/` for this lab record.

- `server/server.js` creates the HTTP server, attaches Socket.IO, and closes it during shutdown.
- `server/realtime/socketServer.js` authenticates socket handshakes, applies expiry disconnects, and publishes safe poll events.
- `server/controllers/pollController.js` publishes events only after successful poll persistence.
- `client/src/context/RealtimeContext.jsx` manages the authenticated connection and reconnect state.
- `client/src/layouts/DashboardLayout.jsx` displays live connection status.
- `client/src/pages/DashboardPages.jsx`, `client/src/pages/PollManagementPage.jsx`, and `client/src/pages/CandidateManagementPage.jsx` subscribe and clean up poll listeners.
- `server/tests/realtime.integration.test.js` covers auth rejection, admin authorization, multiple recipients, event payload safety, create/update/delete events, and disconnect.

Socket events:

| Event | Emitted after | Payload |
| --- | --- | --- |
| `poll:created` | Successful admin poll creation | `{ poll }` with public poll fields only |
| `poll:updated` | Successful admin poll update | `{ poll }` with public poll fields only |
| `poll:deleted` | Successful admin poll deletion | `{ pollId }` |

The socket server has no client poll-publishing handlers. Poll mutation authorization remains enforced by the existing REST routes and role middleware.

## Output

Recorded command results:

- `npm --prefix client test` — 5 passed, 0 failed.
- `npm --prefix server test` — 9 passed, 0 failed; 4 database integration tests skipped because the plain unit command does not load `server/.env.test`.
- `npm --prefix server run test:integration` — 11 passed, 0 failed, 0 skipped. The integration suite loaded its isolated configuration and passed the database-name guard for `votepulse_test`.
- `npm run build` — passed. Vite reported the existing large-chunk advisory for a generated bundle over 500 kB.
- `npm run dev` — started the Express server, connected MongoDB, and started Vite. The frontend returned HTTP 200, and `/api/health` through the Vite proxy returned HTTP 200.

Screenshots were not captured in this environment. See `Output/EVIDENCE_STATUS.md` for the evidence record.

## Result

Authenticated VotePulse clients can receive server-published poll activity over Socket.IO. The existing JWT-backed REST authorization remains responsible for mutations. Integration tests verified unauthenticated socket rejection, voter mutation denial, and one create/update/delete notification reaching both authenticated admin and voter sockets. Frontend development startup and the API proxy were also verified.

## Date of Submission

30 December 2026

## Rubrics

| Assessment area | Marks |
| --- | ---: |
| Existing server and React integration preserved | 15 |
| Socket authentication, role checks, and safe payloads | 25 |
| Poll lifecycle events emitted after successful persistence | 20 |
| React connection status, refresh behavior, and cleanup | 15 |
| Automated tests and isolated database safeguards | 15 |
| Documentation and genuine evidence reporting | 10 |
| **Total** | **100** |
