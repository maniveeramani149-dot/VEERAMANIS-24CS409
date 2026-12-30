# EXPERIMENT 02

## Title
Building REST APIs with Express.js and MongoDB

## Aim
Develop and test RESTful APIs using Node.js, Express.js, and MongoDB for managing VotePulse polls and candidates.

## Algorithm
1. Authenticate API requests and verify administrator role for mutations.
2. Validate request fields and MongoDB ObjectIds.
3. Create, retrieve, update, or delete poll records using the Mongoose Poll model.
4. Create, retrieve, update, or delete candidates using the Candidate model scoped to a poll.
5. Prevent changes that conflict with existing election participation or ballot records.
6. Return the established JSON response envelope and meaningful HTTP status codes.
7. Run the isolated MongoDB integration tests and client production build.

## Software Required
Node.js, npm, Express.js, MongoDB, Mongoose, React, Vite, and a web browser. Integration testing uses Node's built-in test runner and the dedicated `votepulse_test` MongoDB database.

## Program
The complete implementation is in the project `server/` and `client/` folders:

- `server/routes/poll.routes.js` — poll list, create, detail, PUT, PATCH, and delete routes.
- `server/controllers/pollController.js` — poll validation, persistence, and election-record safeguards.
- `server/routes/candidate.routes.js` — nested candidate collection and candidate-by-ID routes.
- `server/controllers/candidateController.js` — candidate validation and poll-scoped persistence.
- `server/models/poll.model.js` and `server/models/candidate.model.js` — Mongoose schemas.
- `server/middleware/authMiddleware.js` and `server/middleware/roleMiddleware.js` — authentication and administrator authorization.
- `server/middleware/error-handler.js` — validation, duplicate-key, cast, and database availability responses.
- `server/tests/poll.integration.test.js` — poll and candidate HTTP integration coverage.
- `client/src/services/pollService.js` — existing Axios calls for poll APIs.

## Output

Executed checks on 2026-12-30:

- `npm test`: 8 passed, 0 failed; 2 MongoDB integration tests skipped by this non-integration command.
- `npm run test:integration`: 9 passed, 0 failed, 0 skipped. This ran authentication integration tests and poll/candidate API integration tests against the dedicated `votepulse_test` database.
- `npm run build`: passed.
- Integration coverage confirmed actual MongoDB persistence and cleanup for poll and candidate create, retrieve, update, and delete operations; also tested invalid fields and IDs, unauthenticated and voter mutation denial, and HTTP 503 behavior while the database is disconnected.

No screenshots were captured. Do not treat this text as screenshot evidence; capture genuine terminal or API-client screenshots if required by the observation record.

## Result
Poll and candidate REST APIs were implemented and verified against MongoDB with the existing authentication, authorization, response, and frontend service conventions.

## Date of Submission
30/12/2026

## Rubrics

| Assessment item | Evidence |
| --- | --- |
| REST endpoint design | Existing Express route structure, including nested poll-scoped candidate resources |
| MongoDB integration | Isolated integration tests verify persisted Poll and Candidate documents |
| Validation and error handling | Invalid field/date and ObjectId checks; mapped Mongoose validation, cast, duplicate-key, and connectivity errors |
| Authentication and authorization | Integration tests cover unauthenticated reads and voter mutation denial |
| Testing and frontend compatibility | Integration suite and production client build passed; existing poll service paths retained |
