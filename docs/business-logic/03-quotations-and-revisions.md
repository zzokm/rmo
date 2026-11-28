# 03 - Quotations and Revisions

Quotations are the binding commercial vehicle connecting pipeline negotiations to warehouse dispatch and accounting entries.

---

## 1. Sequential Auto-Numbering

Every quotation is assigned an immutable, sequentially incremented identifier:
- Format: `QUO-XXX` (e.g., `QUO-001`, `QUO-002`, ..., `QUO-013`).
- Generation inspects existing active quotations and historical revision records to guarantee zero collisions, even when prior quotations are archived.

---

## 2. Immutable Revision Snapshots

When terms, line items, pricing, or discounts change on an issued quotation, the previous version is preserved as an immutable snapshot in `rmo_quotation_revisions_v1`:
- **Revision Counter**: `revisionNumber` starts at `1` and increments (`Rev 1`, `Rev 2`, `Rev 3`).
- **Snapshot Payload**: Each revision preserves full item breakdown, applied discounts, customer tier, subtotal, tax, net total, timestamp, and author.
- **Audit Comparison**: Users can view any historical revision side-by-side with the current working draft. Revisions are read-only and cannot be altered retrospectively.

---

## 3. Validity Windows & Expiry Logic

Quotations carry defined temporal validity constraints:
- `validFrom`: Date of issuance (ISO string).
- `validUntil`: Formal expiration cutoff (defaults to 30 calendar days from issuance).
- `isQuotationExpired(quotation)`: Evaluates whether `Date.now() > new Date(quotation.validUntil)`.
- If expired:
  - Quotation displays an **Expired** badge.
  - Conversion to Sales Order is strictly inhibited.
  - Rep must clone or issue a new revision with extended validity to proceed.

---

## 4. Price List Tier Defaults & Inline Custom Pricing

Products originate from the master catalog with tiered base pricing depending on customer classification:
- `Retail`: Base MSRP (`unitPrice`).
- `Commercial`: 10% baseline commercial discount.
- `Trade / Outfitter`: Preferred outfitter rate (`tradePrice`).

### Inline Unit Price Edits
Sales representatives can customize line-item unit prices directly within the quotation line-item table:
- **Price Floor Enforcement**: Unit price cannot be reduced below the item's minimum product cost floor.
- **Dynamic Recalculation**: Editing any unit price triggers instant re-computation of:
  - Line Item Subtotal: `qty * unitPrice`
  - Commercial Discount: `subtotal * (discountPercent / 100)`
  - Tax (8.25% default rate)
  - Net Quotation Total
