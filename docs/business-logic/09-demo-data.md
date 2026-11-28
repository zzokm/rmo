# 09 - Demo Data and Mathematical Reconciliation

To ensure realistic, comprehensive demonstrations and verifiable end-to-end testing, RMO incorporates a high-fidelity seeded dataset.

---

## 1. Seeded Entity Volumes

The standard seed dataset defined in `src/lib/mock-data.ts` comprises:

- **25 Leads (`LEAD-001` through `LEAD-025`)**:
  - Distributed across all statuses: `New` (7), `Contacted` (6), `Qualified` (7), `Unqualified` (5).
  - Multi-channel source attribution: Web enquiry, Referral, Event, Partner, Direct.
- **15 Opportunities (`OPP-001` through `OPP-015`)**:
  - Spanning all pipeline stages: `New` (3), `Qualified` (2), `Proposal` (3), `Negotiation` (4), `Closed Won` (2), `Closed Lost` (1).
- **12 Quotations (`QUO-001` through `QUO-012`)**:
  - Covering all quotation statuses: `Draft` (3), `Pending Approval` (2), `Approved` (3), `Converted` (2), `Expired` (1), `Rejected` (1).
- **8 Sales Orders (`SO-001` through `SO-008`)**:
  - Covering confirmed dispatches, pending warehouse releases, and cancellation/refund workflows.
- **20 Catalog Products (`SKU-001` through `SKU-020`)**:
  - Spanning tents, sleeping bags, packs, outerwear, climbing gear, boots, and electronics.

---

## 2. Mathematical Reconciliation

The seed dataset is strictly reconciled to eliminate discrepancies across dashboards, reports, and detail views:

| Metric | Target Value | Verification Equation |
| :--- | :--- | :--- |
| **Confirmed Revenue** | `$25,230.00` | Sum of confirmed Sales Orders `SO-001` through `SO-008` |
| **Pipeline Conversion Rate** | `25.0%` | Closed Won count / (Total Finished Deals) |
| **CSAT Score** | `90.0%` | Seeded customer review average across feedback records |
| **Corporate Discount Pool** | `$307,500.00` | `$350,000.00 (Initial Budget)` − `$42,500.00 (Approved Concessions)` |
| **Catalog Count** | `20 Products` | Products `SKU-001` to `SKU-020` active in Price Lists |

---

## 3. Demo Reset Mechanics

Users can reset all local mutations back to pristine demo defaults at any time:
- In the top header user menu, click **"Reset Demo Data"** (`data-testid="reset-demo-data-btn"`).
- This clears all local storage keys (`rmo_leads_v1`, `rmo_quotations_v3`, `rmo_approvals_v1`, etc.) and re-seeds the exact baseline datasets.
- An instant toast notification confirms the reset without requiring manual browser cache clearing.
