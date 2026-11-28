# 04 - Discount Tiers and Budget Management

To protect gross margins while empowering commercial agility, RMO operates a tiered delegation hierarchy for commercial price concessions backed by a finite corporate discount pool.

---

## 1. Approval Tier Boundaries

Commercial discount percentages requested on quotations fall into three governance tiers:

| Discount Range | Authority Required | Designated Approver | Notification Target |
| :--- | :--- | :--- | :--- |
| **0.0% – 10.0%** | Representative Discretion | Sales Representative | Self-approved |
| **10.1% – 15.0%** | Sales Manager Approval | Sam Reyes (`USR-004`) | `Sales Manager` role inbox |
| **> 15.0%** | Sales Director Approval | Elena Rostova (`USR-005`) | `Sales Director` role inbox |

---

## 2. Corporate Discount Budget ($350,000)

RMO operates an annual commercial discount pool allocated to absorb price adjustments:
- **Baseline Budget**: `$350,000.00` per fiscal year.
- **Budget Deduction**: When a discount approval request is marked `Approved`, the dollar concession (`subtotal * discountPercent`) is formally deducted from the remaining pool.
- **Tracking & Warnings**:
  - `budgetRemaining = $350,000 - consumedDiscounts`
  - When remaining budget dips below 20% ($70,000), system alerts highlight budget depletion risks to sales directors.

---

## 3. Approval Workflow State Machine

Requests for concession are managed in `rmo_approvals_v1`:
1. `Pending`: Triggered whenever a quotation with `discountPercent > 10%` is submitted for approval.
2. `Approved`: Approver validates justification and accepts concession. Quotation is unlocked for order conversion.
3. `Rejected`: Approver rejects proposed concession. Quotation reverts to standard pricing or draft revision.
