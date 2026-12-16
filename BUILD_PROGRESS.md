# 5am.routes | Build scorecard

Updated: 2026-12-17. Branch: step-1/fork-cleanup. Goal: $300 net profit before spending.

| ASTRA milestone | Score | Evidence / remaining gate |
|---|---:|---|
| 1. Fork cleanup | 3/3 | Rebrand, clean poster, AGPL license + attribution footer implemented. |
| 2. Design system | 2/2 | Three-section responsive builder, typography, themes, stats, hero and navigation. Real vector-derived street maps and compact red/yellow endpoint pins. |
| 3. Route sources | 2/3 | Seven reference GPX presets, NYC default, local manual upload. Strava integration implemented and mocked; live authorization blocked by account eligibility, configuration, and test activity. |
| 4. Sales | 1/2 | $19/$49/$99 product selector and demo cart. Stripe and paid-order fulfillment/300 DPI export not connected. |

**8/10 prompt work packages completed (80%).** This counts implemented/tested prompt requirements, not production or commercial readiness; Strava is only mock-tested. The PRD also requests 10–15 courses; seven are present. Tokyo remains the existing 2025 reference per founder instruction. The other six are 2026 reference tracks, not official survey data. Confirm commercial reuse rights before sales; sample stats are editable.

## Step 3 changes
- api/strava/{auth,callback,activities,activity,disconnect}.js: Vercel-compatible handlers.
- server/strava.js: OAuth state validation, token exchange/refresh, encrypted HttpOnly cookie, API v3 activity list and selected GPS stream, revocation. No token in front-end bundle.
- src/features/routes/ui/RoutesPage.tsx: connection dialog, latest ten activities, plot chosen route and fill data, GPX preset loading with offline fallback.
- public/gpx/{tokyo,boston,london,sydney,berlin,chicago,nyc}.gpx and scripts/generate-race-gpx.mjs: references from the existing catalog, unchanged geometry.
- public/sw.js: bypass API requests.
- tests/strava.test.mjs: mocked integration test (run node --test tests/strava.test.mjs).
- .env.example: server environment keys, no credentials.

## Blockers and next decisions
- Founder is signed in to Strava on a Free Account; /settings/api redirects to account settings. Strava's developer documentation now requires an active subscription for new API applications. No payment authorized. https://developers.strava.com/docs/getting-started/
- Configure STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET, STRAVA_SESSION_SECRET (random secret 32+ characters) and NEXT_PUBLIC_APP_URL in the hosting environment, not Git. Set app callback domain to the real deploy hostname. Test with a recorded GPS activity. New applications start in single-athlete mode; capacity expansion/review required for customers.
- Review Strava API agreement and permission for customer-specific print fulfillment before commercial integration. https://www.strava.com/legal/api
- Vercel Hobby is non-commercial only; check compliant free hosting before any revenue launch. https://vercel.com/docs/plans/hobby
- Obtain commercial reuse permissions for third-party course geometry; source list in src/features/routes/domain/SOURCES.md.
- Step 4: create Stripe test checkout for all three SKUs, validate payment and poster configuration, implement actual 5400 × 7200 output for 18 × 24 inches at 300 DPI, test manual fulfillment; then enable live billing.

## Business scorecard
- Revenue: unverified. Orders: unverified. Spend by this session: $0. Profit target: $300.
- Target: six framed sales at modeled $51.83 net each = $310.98 (before unmodeled costs).
- Phase 1 after launch: 30 personalized GPX-based preview mockups and organic demos, 2 per day. Do not claim sales before payment validation.
