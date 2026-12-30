# Experiment 5 evidence status

Validation performed on 2026-12-30:

- `npm --prefix client test`: 5 passed, 0 failed.
- `npm --prefix server test`: 9 passed, 0 failed; 2 integration tests skipped by the default command.
- `npm --prefix server run test:integration`: 9 passed, 0 failed, 0 skipped.
- `npm run build`: passed.

Client tests cover empty registration values, invalid email, password byte limit and confirmation, poll title/date validation, candidate name and duplicate validation, and safe HTTP/network error messages. Server integration coverage exercises actual authentication and persisted API validation.

No genuine screenshots showing valid or invalid form submissions were captured. Capture real browser screenshots if required for the observation record; do not include credentials or authentication tokens.
