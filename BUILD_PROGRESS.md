# 5am.routes | Build scorecard

Updated: 2026-12-17. Branch: step-1/fork-cleanup. Goal: $300 net profit before spending. First validation gate: at least one paid poster order before the 30-day Strava trial expires (approximately 2027-01-15; verify billing date). If no order, discontinue the project under founder direction.

| ASTRA milestone | Score | Evidence / remaining gate |
|---|---:|---|
| 1. Fork cleanup | 3/3 | Rebrand, clean poster, AGPL license + attribution footer implemented. |
| 2. Design system | 2/2 | Three-section responsive builder, typography, themes, stats, hero and navigation. Real vector-derived street maps and compact red/yellow endpoint pins. |
| 3. Route sources | 2/3 | Seven reference GPX presets, NYC default, local manual upload. Strava integration implemented and mocked; Strava application registered under Prints; live OAuth verified on private Netlify; account has zero activities, selected GPS import still pending. |
| 4. Sales | 1/2 | $19/$49/$99 product selector and demo cart. Stripe checkout/receipt validation implemented, mock-tested, and verified through a real sandbox Checkout Session; full-resolution PNG/PDF export implemented with dimension and metadata tests. Browser QA generated a 5400 x 7200 NYC PNG and matching PDF using bundled vector data; Stripe sandbox digital checkout, cancellation, successful receipt and PDF download verified; live billing and live-map export for arbitrary GPX pending. |

**8/10 prompt work packages completed (80%).** This counts implemented/tested prompt requirements, not production or commercial readiness; Strava live OAuth and empty-list behavior verified; selected GPS activity import remains mock-tested. The PRD also requests 10–15 courses; seven are present. Tokyo remains the existing 2025 reference per founder instruction. The other six are 2026 reference tracks, not official survey data. Confirm commercial reuse rights before sales; sample stats are editable.

## Step 3 changes
- api/strava/{auth,callback,activities,activity,disconnect}.js: Vercel-compatible handlers.
- server/strava.js: OAuth state validation, token exchange/refresh, encrypted HttpOnly cookie, API v3 activity list and selected GPS stream, revocation. No token in front-end bundle.
- src/features/routes/ui/RoutesPage.tsx: connection dialog, latest ten activities, plot chosen route and fill data, GPX preset loading with offline fallback.
- public/gpx/{tokyo,boston,london,sydney,berlin,chicago,nyc}.gpx and scripts/generate-race-gpx.mjs: references from the existing catalog, unchanged geometry.
- public/sw.js: bypass API requests.
- tests/strava.test.mjs: mocked integration test (run node --test tests/strava.test.mjs).
- .env.example: server environment keys, no credentials.

## Blockers and next decisions
- Founder activated a 30-day Strava trial (subscription since 2026-12-16). Registered 5am.routes under Prints with GitHub website, local callback domain and brand icon. No API credentials in Git or chat. No paid plan authorized. https://developers.strava.com/docs/getting-started/
- Configure STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET, STRAVA_SESSION_SECRET (random secret 32+ characters) and NEXT_PUBLIC_APP_URL in the hosting environment, not Git. Set app callback domain to the real deploy hostname. Test with a recorded GPS activity. New applications start in single-athlete mode; capacity expansion/review required for customers.
- Review Strava API agreement and permission for customer-specific print fulfillment before commercial integration. https://www.strava.com/legal/api
- Vercel Hobby is non-commercial only. Netlify adapter prepared and smoke-tested; business Netlify private source preview deployed and checkout endpoint verified. Review plan limits before launch. https://vercel.com/docs/plans/hobby
- Obtain commercial reuse permissions for third-party course geometry; source list in src/features/routes/domain/SOURCES.md.
- Step 4: verify Stripe test checkout for all three SKUs and poster configuration, render actual 5400 × 7200 output for 18 × 24 inches at 300 DPI, test manual fulfillment; then enable live billing.

## Business scorecard
- Revenue: unverified. Orders: unverified (0 verified). Spend by this session: $0. Profit target: $300. Trial survival target: 1 paid poster before renewal.
- Target: six framed sales at modeled $51.83 net each = $310.98 (before unmodeled costs).
- Phase 1 after launch: 30 personalized GPX-based preview mockups and organic demos, 2 per day. Do not claim sales before payment validation.

## Step 4 implementation update
- Stripe Checkout REST endpoint uses server-controlled prices, payment mode plus matching paid receipt validation, rejects inconsistent orders, and disables live billing unless explicitly configured. Test keys only until approved. Physical shipping blocked until configured. No private GPS in Stripe metadata.
- Print export renders map geometry natively at print resolution, preserves the typography/stats and pins, writes PDF physical dimensions and 300 DPI PNG metadata. Tests verify the PDF structure, dimensions, and PNG metadata. Browser QA visually verified the NYC poster with bundled map geometry and both endpoint pins; PNG 5400 x 7200, 9,757,652 bytes; PDF 9,251,821 bytes. Arbitrary GPS track via live MapLibre is still unverified.
- Pending deployment: GitHub password recovery temporarily restricted. Netlify CLI manual deployment fallback documented in LAUNCH_CHECKLIST.md; no CLI installed in this workspace. Do not claim launch or verified sales.
- Live delivery requires webhook or dashboard-backed manual fulfillment, receipt recovery, source reuse rights and policies. See LAUNCH_CHECKLIST.md.

- First-sale campaign and daily ledger now documented in FIRST_SALE_PLAYBOOK.md. No outreach or sales were claimed or executed. Netlify's official ChatGPT connection is the preferred deployment fallback after GitHub installation auth restriction; connection authenticated to the personal account, so the business-team dashboard was used instead.

## Deployment update
- Private full-source Netlify preview built in the grindingfrom5am team. The checkout status endpoint responds with disabled billing (no Stripe keys). No public release. GitHub automatic integration still blocked by account recovery. No cash spent.


## Live OAuth verification
- Business Netlify app has hidden client and session secrets, stable app callback, successful private redeploy and working live OAuth authorization. Empty account correctly displays no activities. No actual activity route was available. No credentials in Git. Public release and Stripe test checkout remain pending.


## Stripe sandbox verification
- Test secret stored only in hidden business Netlify environment variables. Corrected the Stripe Endive API compatibility issue: allowed_payment_method_types, API version 2026-09-30.endive. Server fix and test committed to the original branch.
- Verified hosted checkout at USD 19, payment cancellation and saved cart, successful fake-card payment, server-side paid receipt, and print-ready download. PDF header PDF-1.4, MediaBox 1296 x 1728 points (18 x 24 inches), embedded 5400 x 7200 image, 9,251,816 bytes. No real funds moved, no sale counted.
- Private app published on stable Netlify domain; physical checkout and live billing disabled. Actual paid sale, public launch, merchant policy/tax details, manual recovery workflow, and race/Strava commercial reuse still pending.
