# EXPERIMENT 05

## Title
Form Validation and Error Handling in React — VotePulse

## Aim
Validate user input in the VotePulse React application, prevent invalid submissions, and present friendly feedback for API and network errors.

## Algorithm
1. Run reusable client-side validation before sending each form request.
2. Show field-specific feedback and retain input when validation or an API request fails.
3. Disable buttons while requests are in progress.
4. Send valid data through the existing Axios services and allow the server to perform authoritative validation.
5. Map common HTTP statuses, timeouts, and network failures to understandable messages.
6. Run client validation tests, server tests, server integration tests, and the production client build.

## Software Required
Node.js, npm, React, Vite, Axios, Express.js, MongoDB, Mongoose, and Node's built-in test runner.

## Program
Actual source references:

- `client/src/utils/formValidation.js` — shared name, email, password, poll, candidate, and API error validation.
- `client/src/pages/LoginPage.jsx` — email/password checks and server feedback.
- `client/src/pages/RegisterPage.jsx` — required name/email/password, confirmation, and voter registration feedback.
- `client/src/pages/PollFormPage.jsx` — title, description, category, and schedule validation.
- `client/src/pages/CandidateManagementPage.jsx` — selected poll, candidate fields, duplicate-name check, and mutation feedback.
- `client/src/services/apiClient.js` and `client/src/context/AuthContext.jsx` — backend field errors and authentication response handling.
- `client/tests/formValidation.test.js` — dependency-free client validation tests.
- Server remains authoritative in `server/controllers/authController.js`, `pollController.js`, and `candidateController.js`.

Poll status is derived by the existing backend from the schedule. The frontend does not submit or edit status because the current API intentionally controls lifecycle state.

## Output
Checks performed on 2026-12-30:

- `npm --prefix client test`: 5 passed, 0 failed.
- `npm --prefix server test`: 9 passed, 0 failed, 2 integration tests skipped by the default non-integration command.
- `npm --prefix server run test:integration`: 9 passed, 0 failed, 0 skipped.
- `npm run build`: passed.

Client tests covered empty registration fields, invalid email, password byte limits and confirmation, invalid poll title/date values, duplicate candidate names, and friendly HTTP/network errors. Server integration tests continued to cover actual registration/login and API validation behavior.

No genuine valid/invalid form screenshots were captured in this session.

## Result
Reusable validation now matches the existing backend constraints, including bcrypt's 72-byte password limit. Forms display field-level errors, preserve values on recoverable errors, disable duplicate submissions, and use friendly messages for authorization, missing records, database availability, server failures, and network problems.

## Date of Submission
30/12/2026

## Rubrics

| Assessment item | Evidence |
| --- | --- |
| Authentication form validation | Shared name/email/password/confirmation rules and five client unit tests |
| Poll and candidate validation | Title, description, category, schedule, candidate, and duplicate-name checks |
| API error handling | Friendly HTTP 400/401/403/404/409/500/503 and network/timeout messages |
| Usability | Field-level errors, invalid styling, preserved input, success/error feedback, disabled submit while saving |
| Compatibility and verification | Existing backend rules retained; server suites and client build passed |
