# Ridgeline Mountain Outfitters (RMO) Business Logic Documentation

Welcome to the comprehensive business logic and architectural specification for the Ridgeline Mountain Outfitters (RMO) Sales Management Application.

> **CRITICAL RULE FOR ALL CONTRIBUTORS & DEVELOPERS:**
> Any future code changes that modify, add, or deprecate business rules, validation constraints, calculation logic, role permissions, or workflows **MUST** update these documents in the same Pull Request. Code and documentation must never drift.

---

## Table of Contents

1. [Roles and Permissions (`01-roles-and-permissions.md`)](./01-roles-and-permissions.md)
   - 9 seeded system roles (`USR-001` through `USR-009`)
   - Route accessibility and navigational guards (Hide-not-Disable principle)
   - Action permissions matrix across quotations, approvals, and legal reviews
   - External role dedicated workspaces (`/legal`, `/warehousing`, `/finance`)

2. [Lead-to-Order Lifecycle (`02-lead-to-order-lifecycle.md`)](./02-lead-to-order-lifecycle.md)
   - Lead status progression (`New` -> `Contacted` -> `Qualified` / `Unqualified`)
   - Mandatory Unqualified reason and audit tracking
   - One-click and auto-convert to Opportunity (`linkedLeadId`, double-conversion guard)
   - Opportunity pipeline stages (`canTransition` state machine)
   - Stage moving rules, manager-only backward transitions, and mandatory Closed Lost reasons
   - Sales Order conversion prerequisite checklist and validation blocking

3. [Quotations and Revisions (`03-quotations-and-revisions.md`)](./03-quotations-and-revisions.md)
   - Auto-numbering sequential IDs (`QUO-001`, `QUO-002`, etc.)
   - Revision version snapshots (`revisionNumber`, immutable history in `rmo_quotation_revisions_v1`)
   - Quotation validity period (`validFrom`, `validUntil`, 30-day default window)
   - Quotation expiration determination (`isQuotationExpired`, status override)
   - Price List channel tier pricing defaults (Commercial vs. Retail vs. Trade)
   - Inline unit price editing, floor validation, and live total recalculation

4. [Discount Tiers and Budget Management (`04-discount-tiers-and-budget.md`)](./04-discount-tiers-and-budget.md)
   - Discount approval tier boundaries (0-10% Rep, 10.1-15% Manager, 15.1%+ Director)
   - Annual corporate discount budget ($350,000 baseline)
   - Discount approval request workflow and state transitions (`rmo_approvals_v1`)
   - Budget balance deduction on approval and warning thresholds

5. [Promotions and Customer Loyalty (`05-promotions-and-loyalty.md`)](./05-promotions-and-loyalty.md)
   - Promo coupon validation rules (`promoRules`, expiration, stacking limits)
   - Commercial vs. promotional discount combination rules
   - Customer loyalty program and Mountain Bucks points model (`rmo_customers_v1`)
   - Earning rate (1 Mountain Buck per $10 order value) and redemption ($1 value per Buck)

6. [Warehousing and Stock Reservations (`06-warehousing-and-reservations.md`)](./06-warehousing-and-reservations.md)
   - Per-line stock availability verification
   - Warehouse reservation dispatching (`rmo_reservations_v1`)
   - Shortage notifications, backorder logging, and warehouse coordinator acknowledgement
   - Forward demand schedule forecasting and transmission to warehouse

7. [Role-Targeted Notifications (`07-notifications.md`)](./07-notifications.md)
   - Role-scoped notification mailbox model (`rmo_notifications_v1`)
   - Event triggers and resolution mechanics (`notify()`, `resolveFor()`)
   - Split-pane drawer/modal interface and unread counter badges
   - Deep-linking from notifications directly to records

8. [Reports, Summaries, and Analytics (`08-reports-and-summaries.md`)](./08-reports-and-summaries.md)
   - Dynamic KPI calculation engine (`src/lib/metrics.ts`)
   - Finance daily transaction summary computation (`src/lib/finance-summary.ts`, `rmo_summaries_v1`)
   - Marketing campaign feedback tracking and CSV export capabilities
   - Role-based report filtering and executive exports

9. [Demo Data and Mathematical Reconciliation (`09-demo-data.md`)](./09-demo-data.md)
   - Complete seeded entity volumes (25 leads, 15 opportunities, 12 quotations, 8 sales orders, 20 products)
   - Exact mathematical reconciliation of financial totals, pipeline metrics, and discount budgets
   - State reset mechanics and test repeatability
