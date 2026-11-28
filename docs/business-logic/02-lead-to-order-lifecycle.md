# 02 - Lead-to-Order Lifecycle

The core revenue engine in RMO transitions opportunities through four interconnected lifecycle stages: **Lead Capture**, **Opportunity Pipeline**, **Quotation Formulation**, and **Sales Order Confirmation**.

---

## 1. Lead Management & Qualification

### Status Progression
Leads adhere to a strictly validated 4-state lifecycle:
1. `New`: Newly captured inbound or outbound contact.
2. `Contacted`: Outreach conducted by assigned sales representative.
3. `Qualified`: Validated budget, authority, need, and timeline (BANT).
4. `Unqualified`: Contact evaluated as unsuitable or not in buying window.

### Unqualified Reason Mandate
- A lead **cannot** be transitioned to `Unqualified` without selecting or supplying an explicit rejection reason (e.g., *Budget Misalignment*, *Competitor Selection*, *No Decision / Frozen Budget*, *Out of Geographical Scope*).
- The reason is persisted in the lead record and displayed on the audit card.

### Opportunity Auto-Conversion & Double-Conversion Guard
- Marking a lead as `Qualified` automatically creates an associated Opportunity record in the pipeline, pre-populating:
  - Account/Customer Name
  - Estimated Deal Amount (parsed from lead interest)
  - Assigned Representative
  - `linkedLeadId` reference
- **Double-Conversion Guard**: A lead with an existing `linkedLeadId` cannot trigger a second conversion. Attempts to re-convert surface a direct link to the existing opportunity.

---

## 2. Opportunity Pipeline & Stage Transition State Machine

Opportunity pipeline transitions are governed by the `canTransition(currentStage, targetStage, role)` state machine defined in `src/lib/pipeline.ts`.

### Pipeline Stages
1. `New`
2. `Qualified`
3. `Proposal`
4. `Negotiation`
5. `Closed Won`
6. `Closed Lost`

### Transition Constraints
1. **One-Step Forward Rule**: Direct progression moves forward sequentially by one stage at a time (e.g., `New` -> `Qualified` -> `Proposal` -> `Negotiation`).
2. **Backward Transition Restriction**: Standard Sales Representatives **cannot** regress an opportunity to an earlier stage. Users with `Sales Manager`, `S&RO Director`, or `Executive` roles possess permission to move deals backward.
3. **Closing Rules**:
   - For standard roles, an opportunity can **only** move to `Closed Won` from `Negotiation`. Skipping preliminary stages directly to `Closed Won` is restricted.
   - An opportunity can be moved to `Closed Lost` from any active stage.
4. **Executive & Director Closed Override**:
   - Users with `Executive` or `S&RO Director` roles hold executive override capabilities (`override_closed_opportunity`), allowing them to move opportunities out of `Closed Won` or `Closed Lost` back to active pipeline stages (e.g. `Negotiation`) or transition directly across stages when operational exceptions arise.
5. **Mandatory Closed Lost Reason**:
   - Moving any opportunity to `Closed Lost` requires a mandatory written reason submitted via modal dialog.
   - The reason is timestamped, attributed to the actor, and appended to the deal history.

---

## 3. Sales Order Conversion Prerequisite Checklist

Before a quotation can be converted into a confirmed `Sales Order` via `src/lib/conversion-checks.ts`, the following 5 validation gates must pass:

1. **Quotation Status Gate**: Must be in `Approved` or `Active` status.
2. **Validity & Expiration Gate**: Current timestamp must not exceed `validUntil`. Expired quotations are blocked from conversion.
3. **Discount Approval Gate**: If discount exceeded rep delegation (>10%), approval status must be `Approved` by Manager or Director.
4. **Legal Compliance Gate**: If non-standard contract terms exist, legal review must be `Approved` by Marcus Vance (`USR-006`).
5. **Warehouse Stock Gate**: Warehouse stock reservation must be `Confirmed` without unaddressed critical shortages.

If any check fails, the conversion button displays an informative tooltip and checklist modal detailing exactly which prerequisite is unresolved.
