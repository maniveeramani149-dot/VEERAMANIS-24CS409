# EXPERIMENT 04

## Title
User Authentication with JWT — VotePulse MERN

## Aim
Implement and verify secure registration, login, JWT session validation, logout, and voter/administrator authorization in the VotePulse MERN application.

## Algorithm
1. Validate registration and login fields on the server.
2. On public registration, reject role fields, normalize the email, check duplicates, and hash the password with bcrypt before storing a voter account.
3. On login, compare the supplied password with the stored bcrypt hash and return a generic credential error on failure.
4. Sign a short-lived JWT with the server-only `JWT_SECRET`, user ID, role, issuer, and audience.
5. Set the token in an HTTP-only cookie scoped to `/api`; require secure cookies for production configuration.
6. Verify token signature, expiry, issuer, and audience in authentication middleware, then reload the user from MongoDB and use that database role for authorization.
7. Clear the cookie on logout and clear the client session when an authenticated API request returns HTTP 401.
8. Run server security/integration tests and build the React client.

## Software Required
Node.js, npm, React, Vite, Express.js, MongoDB, Mongoose, bcryptjs, jsonwebtoken, and a modern web browser.

## Program
Actual implementation files:

- `server/models/user.model.js` — user fields, role constraints, unique email index, and hidden password hash.
- `server/controllers/authController.js` — registration, duplicate handling, login, profile response, and logout.
- `server/routes/auth.routes.js` — authentication endpoints.
- `server/config/env.js` — JWT secret/expiry and cookie environment validation.
- `server/utils/auth.js` — token signing/verification and cookie options.
- `server/middleware/authMiddleware.js` and `roleMiddleware.js` — database-backed session verification and voter/admin authorization.
- `server/tests/auth.security.test.js` and `server/tests/auth.integration.test.js` — unit/security and MongoDB-backed authentication coverage.
- `client/src/context/AuthContext.jsx` and `client/src/services/apiClient.js` — session refresh, cookie-based API calls, and 401 session handling.
- `client/src/pages/LoginPage.jsx`, `RegisterPage.jsx`, `client/src/components/ProtectedRoute.jsx`, and `AdminRoute.jsx` — authentication forms and route guards.

## Output
Checks performed on 2026-12-30:

- `npm --prefix server test`: 9 passed, 0 failed, 2 integration tests skipped by the default non-integration command.
- `npm --prefix server run test:integration`: 9 passed, 0 failed, 0 skipped. Authentication cases covered successful voter registration, duplicate registration, persisted bcrypt hashes, login success/failure, authenticated profile, logout, public role restriction, and voter/admin route authorization. Security tests also checked JWT expiry, wrong secret, issuer/audience, and production cookie configuration.
- `npm run build`: passed.

No screenshots were captured and no browser session was run for visual or console checks. Do not treat the test output above as screenshot evidence.

## Result
The existing JWT authentication system was retained and verified. The frontend now clears its in-memory session when a protected API call returns 401, allowing protected routes to redirect to login. Public registration remains voter-only; the server reads the actual user role from MongoDB for authorization.

## Date of Submission
30/12/2026

## Rubrics

| Assessment item | Evidence |
| --- | --- |
| Registration and password handling | Integration tests verify voter creation, duplicate rejection, and persisted bcrypt hash |
| JWT security | Tests cover expiry, secret, issuer, audience, and production cookie security |
| Authentication lifecycle | Tests cover login, authenticated profile, and logout cookie clearing |
| Role authorization | Integration tests check voter/admin access; server middleware loads current user role |
| Frontend session behavior | HTTP-only cookie API client, startup session refresh, role-aware redirect, 401 handling |
