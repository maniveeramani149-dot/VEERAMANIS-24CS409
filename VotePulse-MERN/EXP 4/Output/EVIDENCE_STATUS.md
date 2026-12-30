# Experiment 4 evidence status

Validation performed on 2026-12-30:

- `npm --prefix server test`: 9 passed, 0 failed, 2 integration tests skipped by this non-integration command.
- `npm --prefix server run test:integration`: 9 passed, 0 failed, 0 skipped.
- `npm run build`: passed.
- Tests verified registration, duplicate email rejection, bcrypt password storage, login success/failure, authenticated profile, logout, voter/admin authorization, role rejection during public registration, token expiry/issuer/audience checks, and production secure-cookie configuration.

No genuine screenshots were captured and no browser console inspection was performed. Capture real login, registration, dashboard, and test output screenshots locally if required for the observation record. Keep account credentials and tokens out of screenshots.
