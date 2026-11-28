# 05 - Promotions and Customer Loyalty

Ridgeline Mountain Outfitters integrates promotional campaigns with a proprietary customer rewards currency (*Mountain Bucks*).

---

## 1. Promotional Code Rules

Promotions are managed in `src/lib/promotions.ts`:
- **Code Validation**: Promotional coupon codes (e.g., `SUMMER20`, `WINTERGEAR`, `TRAIL15`) are checked against active dates, minimum spend thresholds, and SKU/category applicability.
- **Stacking Restrictions**:
  - Promotional discounts can stack with standard customer tier pricing (e.g. Retail vs Trade).
  - Promotional discounts **cannot** stack with discretionary manager-approved commercial discount concessions exceeding 10% unless explicitly authorized by a promotion rule flag (`allowCommercialStacking: true`).

---

## 2. Customer Loyalty & Mountain Bucks Model

Customer loyalty accounts are stored and tracked in `rmo_customers_v1`:
- **Earning Mechanism**: Customers earn **1 Mountain Buck for every $10.00 spent** on confirmed, non-refunded Sales Orders.
- **Redemption Value**: **1 Mountain Buck = $1.00 USD** credit toward future purchases.
- **Redemption Limits**:
  - Mountain Bucks may be redeemed on quotations up to a maximum of 25% of the pre-tax order total.
  - Redeeming Mountain Bucks deducts the points immediately from the customer's balance upon order conversion.
  - In the event of order cancellation or refund, redeemed Mountain Bucks are credited back to the customer's account.
