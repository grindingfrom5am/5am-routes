# 5am.routes launch checklist

Goal: One verified paid poster before the trial renews (approximately January 15, 2027). Total upfront spend $0. Longer initial target: $300 net profit. Do not count test payments.

## Blockers before first sale
- [x] Deploy private 5am.routes preview on a commercial-compatible free host with serverless functions. Netlify checkout status endpoint verified; public launch remains pending.
- [ ] Verify selected GPS activity import and route rendering. Client ID/secret, hidden session key, stable callback and live OAuth have been configured and verified on private Netlify. Account has zero activities. Only one athlete initially allowed; request app review/capacity when appropriate.
- [ ] Verify source permission for race reference tracks and fulfillment rights for Strava data. Until cleared, market the independently user-provided GPX workflow first; do not sell third-party course reference tracks without permission.
- [x] Configure Stripe test key (no charges). Hosted $19 test payment, cancellation, verified receipt and PDF download passed. Receipt mismatch covered by a mock test. PDF: 5400 x 7200 pixels, 18 x 24 inches.
- [ ] Enable live key and STRIPE_LIVE_ENABLED only after founder approval, merchant verification, delivery recovery and policies.
- [ ] Set actual shipping region/rate and verify Printful/Gelato fulfillment cost and shipping. Keep physical checkout disabled until this is done. Digital $19 is the fastest route to validation.
- [x] Browser QA: exported NYC bundled vector poster at 5400 x 7200; visually checked PNG, pins, typography and stats; PDF generated with 18 x 24 page size.
- [ ] Test live MapLibre arbitrary GPX export on desktop/mobile; open PDF in viewer and inspect print detail.
- [ ] Publish policies: consent and deletion/access, privacy, digital delivery, returns and applicable statutory rights, support details, map attribution beyond front poster; no route data in payment metadata. Make refund/shipping/tax details explicit.
- [ ] Verify Stripe live webhook or dashboard-based manual fulfillment/receipt recovery before advertising. Current checkout verifies paid return but does not have webhook/storage fulfillment; do not advertise guaranteed delivery.
- [ ] Confirm trial renewal date and cancellation procedure.

## First order sprint
- Day 1: Live digital SKU, completed mobile test, test receipt and export.
- Day 2: Record two 10-second demos using consented GPX: import -> preview -> digital artwork; publish with link.
- Days 2-5: Contact 10 relevant recent marathon finishers per day (30 total initial target), no spam, offer one personalized preview using a GPX they provide. No private/public Strava data scraping.
- Target one paid order; optional progression: five more framed orders only after fulfillment pricing validation.
- Daily track: outreach, preview requests, checkouts, verified payments, fulfillment, gross receipts, fees, refunds and actual net profit. No paid ads until $300 net profit.
- Day 25: Check results, complete fulfillment, determine whether renewal is justified. If zero paid orders, stop under founder direction and cancel recurring subscription before charge.

## Manual deployment fallback
GitHub password recovery is temporarily restricted. Repository remains intact. Netlify's CLI can deploy prebuilt files plus functions without GitHub integration. On a trusted local terminal with Node/Bun and authorized network access:
1. Open the repository working directory; run bun install and bun run build.
2. Run npx netlify-cli login; complete the browser authorization yourself.
3. Run npx netlify-cli deploy --dir dist --functions netlify/functions for a preview. Choose a new app in the grindingfrom5am Free team. Do not select a paid plan.
4. Set environment variables through the app's Netlify dashboard; use the confirmed app URL for NEXT_PUBLIC_APP_URL and the exact hostname on Strava. Keep credentials out of Git/CLI logs.
5. Deploy a test preview, verify endpoints, then use npx netlify-cli deploy --prod --dir dist --functions netlify/functions only after launch gates are met.
Manual deployment is not yet verified on the current host, and the CLI is not installed here.

## Verified alternative
- Netlify business team: rainbow-bienenstitch-a483f5 (private source preview). The source ZIP build deploys serverless functions successfully. Checkout status returns disabled before key configuration. GitHub continuous deployment is still pending.


