# 08 - Reports, Summaries, and Analytics

Analytics and reporting dashboards provide real-time operational visibility across pipeline health, fulfillment metrics, and fiscal performance.

---

## 1. Dynamic Metric Calculation Engine

Metrics are calculated dynamically from transactional source data via `src/lib/metrics.ts`:
- **Total Revenue**: Sum of confirmed, non-cancelled Sales Orders (`$25,230` in demo baseline).
- **Pipeline Stage Conversion Rate**: Ratio of deals successfully progressing from `New` through `Closed Won` (asserted at `25.0%` in baseline data).
- **Average Deal Size**: Total pipeline dollar value divided by active deal count.
- **Customer Satisfaction (CSAT)**: Average score recorded across customer feedback submissions (asserted at `90.0%`).

---

## 2. Daily Finance Summary (`/finance/summaries/[date]`)

The finance reconciliation module (`src/lib/finance-summary.ts`, `rmo_summaries_v1`) automates end-of-day auditing:
- Computes daily gross sales, applied discounts, collected sales tax, and net cash/card receipts.
- Segregates card transactions vs. cash on delivery receipts.
- Generates downloadable CSV reconciliation ledgers for accounting audits.
- Sales Managers can trigger manual calculation on demand using the "Generate Now" tool.

---

## 3. Marketing Campaign Feedback & Performance

Marketing Specialists (`USR-009`) have access to campaign telemetry:
- Inbound lead conversion rates by campaign tag (e.g., `SUMMER2026-EXPEDITION`, `ROCKY-OUTPOST-PROMO`).
- Direct customer feedback ratings correlated with marketing channels.
- CSV export for campaign attribution and ROI analysis.
