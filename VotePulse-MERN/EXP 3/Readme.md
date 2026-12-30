# EXPERIMENT 03

## Title
Building the Frontend with React — VotePulse

## Aim
Develop a responsive VotePulse frontend using React, React Router, Axios, Tailwind CSS, Lucide React, and Framer Motion, and connect supported screens to the Express API.

## Algorithm
1. Start the Vite client and Express API.
2. Load the authenticated account using the shared authentication context.
3. Route visitors to public pages and require authentication for dashboard pages.
4. Restrict poll creation, editing, candidate management, and user administration routes to administrators.
5. Retrieve polls through the Axios poll service and show loading, empty, and error states.
6. Retrieve candidate records through the nested poll candidate API and expose administrator create, edit, and delete actions.
7. Build the frontend and smoke-check the client and API routes.

## Software Required
Node.js, npm, React, Vite, React Router, Axios, Tailwind CSS, Lucide React, Framer Motion, Express.js, MongoDB, and a modern web browser.

## Program
Relevant implementation files:

- `client/src/App.jsx` and `client/src/components/ProtectedRoute.jsx`, `AdminRoute.jsx` — public, authenticated, and administrator route handling.
- `client/src/layouts/PublicLayout.jsx` and `DashboardLayout.jsx` — public navigation, responsive dashboard navigation, and account controls.
- `client/src/pages/HomePage.jsx`, `LoginPage.jsx`, and `RegisterPage.jsx` — public and authentication screens.
- `client/src/pages/DashboardPages.jsx` and `PollManagementPage.jsx` — live poll summary, poll directory, and analytics based on available poll records.
- `client/src/pages/PollFormPage.jsx` and `CandidateManagementPage.jsx` — administrator poll and candidate forms.
- `client/src/components/CandidateCard.jsx` and `Feedback.jsx` — reusable candidate, loading, and feedback components.
- `client/src/services/apiClient.js`, `pollService.js`, and `candidateService.js` — Axios integration with existing API routes.

## Output
Checks performed on 2026-12-30:

- `npm run build`: passed.
- `npm --prefix server test`: 8 passed, 0 failed; 2 integration tests skipped by the default non-integration command.
- `npm --prefix server run test:integration`: 9 passed, 0 failed, 0 skipped.
- Combined development startup: Vite and Express started; MongoDB connected.
- HTTP smoke checks: landing route and transformed dashboard/candidate modules returned 200; API health and database health returned 200; unauthenticated poll and candidate API requests returned 401.

No browser session or screenshots were captured. These HTTP checks do not verify visual behavior or browser console output.

## Result
The frontend uses live poll and candidate data for supported workflows, protects dashboard routes by session and role, and builds successfully. Voting-history records, vote totals/results, settings changes, and user-administration APIs remain unavailable and are presented without fabricated content.

## Date of Submission
30/12/2026

## Rubrics

| Assessment item | Evidence |
| --- | --- |
| React pages and reusable components | Existing public/auth pages retained; candidate cards, feedback, and loading components added |
| Routing and access control | Protected dashboard routes and administrator-only nested routes |
| API integration | Live polls and nested candidate retrieval and administrator candidate mutations |
| Validation and user feedback | Existing auth and poll form validation retained; candidate validation and API error states added |
| Responsive interface and verification | Existing visual system retained; production build and HTTP smoke checks passed |
