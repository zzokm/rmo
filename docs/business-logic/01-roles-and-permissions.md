# 01 - Roles and Permissions

Ridgeline Mountain Outfitters (RMO) utilizes a role-based access control (RBAC) model tailored to multi-department enterprise sales operations.

---

## 1. System Roles Directory

The system is seeded with 9 canonical user roles (`USR-001` through `USR-009`) in `src/lib/auth.ts`:

| ID | Name | Role | Department / Function | Primary Scope |
| :--- | :--- | :--- | :--- | :--- |
| `USR-001` | Omar Khaled | `Sales Representative` | Direct Sales | Colorado / Denver HQ |
| `USR-002` | Alex Morgan | `Sales Representative` | Direct Sales | Enterprise & Key Accounts |
| `USR-003` | Jordan Lee | `Sales Representative` | Direct Sales | Regional Outposts |
| `USR-004` | Sam Reyes | `Sales Manager` | Sales Leadership | Commercial Approvals (10.1%–15%) |
| `USR-005` | Elena Rostova | `Sales Director` | Executive Leadership | Executive Approvals (>15%) |
| `USR-006` | Marcus Vance | `Legal & Compliance` | Risk & Legal | Contract Terms Review (`/legal`) |
| `USR-007` | Priya Sharma | `Warehouse Coordinator`| Supply Chain | Stock Reservations (`/warehousing`) |
| `USR-008` | David Kim | `Finance Analyst` | Accounting | Daily Audits & Summaries (`/finance`)|
| `USR-009` | Chloe Bennett | `Marketing Specialist`| Marketing | Campaign Feedback & Tracking |

---

## 2. Navigational and Route Guards

Access control follows the **Hide-not-Disable** principle: navigational links, action buttons, and route destinations that a user does not have permission to access are hidden completely rather than displayed in a disabled state, reducing visual clutter and cognitive overhead.

### Route Access Matrix

| Route | Rep (`USR-001..003`) | Manager (`USR-004`) | Director (`USR-005`) | Executive (`USR-004`) | Legal (`USR-006`) | Warehouse (`USR-007`) | Finance (`USR-008`) | Marketing (`USR-009`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `/` (Dashboard) | View (Team) | View (Global) | View (Global) | View (Global) | Redirect `/legal` | Redirect `/warehousing` | Redirect `/finance` | View (Marketing) |
| `/leads` | Full | Full | Full | Full | Hidden | Hidden | Hidden | Read-Only |
| `/opportunities` | Full | Full (Override) | Full (Override) | Full (Override & Closed) | Hidden | Hidden | Hidden | Read-Only |
| `/quotations` | Full | Full | Full | Full | Read-Only | Read-Only | Read-Only | Read-Only |
| `/sales-orders` | Full | Full | Full | Full | Read-Only | Read-Only | Read-Only | Read-Only |
| `/approvals` | View Submissions | Approve <=15% | Approve Any | Approve Any | Hidden | Hidden | Hidden | Hidden |
| `/legal` | Hidden | Hidden | View / Inspect | Full Review / Inspect | Full Review | Hidden | Hidden | Hidden |
| `/warehousing` | Hidden | Hidden | View / Inspect | Full Review / Inspect | Hidden | Full Allocation | Hidden | Hidden |
| `/finance` | Hidden | Hidden | View / Inspect | Full Review / Inspect | Hidden | Hidden | Full Audit | Hidden |
| `/reports` | Rep Scope | Global Scope | Global Scope | Global Scope | Hidden | Hidden | Financials | Campaign ROI |

### Executive & Director Permission Inheritance
- **Manager Capabilities Inheritance**: `S&RO Director` and `Executive` roles inherit all capabilities assigned to `Sales Manager` (assigning leads, backward stage transitions, approving <=15% discount tiers, finance summaries).
- **Executive Override for Closed Deals**: `Executive` and `S&RO Director` hold the `override_closed_opportunity` capability, enabling them to move deals out of `Closed Won` and `Closed Lost` back to active pipeline stages or directly adjust stages across the pipeline.

---

## 3. Dedicated External Role Workspaces

External operational departments interface through specialized, distraction-free workspaces:

1. **Legal & Compliance Workspace (`/legal`)**:
   - Lists all quotations flagged with non-standard legal terms.
   - Allows Marcus Vance (`USR-006`) to review clause deltas, approve standard riders, issue redlines with corrective remarks, or reject high-risk contractual proposals.
   - Quotations marked with pending legal review cannot convert to Sales Orders until Approved.

2. **Warehouse Coordination Workspace (`/warehousing`)**:
   - Receives stock reservation dispatches triggered during quotation preparation.
   - Displays real-time inventory counts against requested allocations.
   - Allows Priya Sharma (`USR-007`) to confirm reservation holds, flag SKU shortages, or suggest backorder fulfillment dates.

3. **Finance & Audit Workspace (`/finance`)**:
   - Ingestion hub for confirmed Sales Orders and finalized payment transactions.
   - Provides David Kim (`USR-008`) with daily reconciliation ledger controls, invoice batch generation, and revenue summary reports.

---

## 4. Header Role Switcher

For evaluation, demonstrations, and multi-persona testing, the top header incorporates an instant **Role Switcher** popover:
- Switching active persona immediately re-evaluates all route protections and component permission gates without requiring a session logout.
- Notification badges, approval queues, and workspace redirects automatically reload to mirror the active identity.
