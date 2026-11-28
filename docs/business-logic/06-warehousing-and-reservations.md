# 06 - Warehousing and Stock Reservations

Order reliability depends on proactive inventory locking and bi-directional coordination with warehouse fulfillment hubs.

---

## 1. Real-Time Stock Availability Verification

During quotation preparation and editing:
- Every line item's requested quantity is compared against available warehouse inventory counts in Denver HQ and regional depots.
- Line items are tagged with status indicators:
  - `In Stock`: Inventory exceeds requested quantity by safe margin.
  - `Low Stock`: Inventory satisfies requested quantity but reaches reserve buffer.
  - `Shortage`: Inventory is insufficient to fulfill full line quantity.

---

## 2. Stock Reservation Dispatch

When a quotation enters `Negotiation` or `Approved` status:
- A formal Reservation Request is transmitted to `rmo_reservations_v1`.
- The request appears in the **Warehouse Coordinator Workspace (`/warehousing`)**.
- Priya Sharma (`USR-007`) or automated fulfillment services acknowledge the reservation:
  - `Confirmed`: Inventory units are soft-locked, preventing reallocation to other quotes.
  - `Shortage Flagged`: Notice sent to sales representative indicating expected arrival date for replenishment batches.

---

## 3. Forward Demand Schedule Forecasting

To assist inventory procurement:
- The system aggregates opportunities in `Proposal` and `Negotiation` stages into forward demand schedules.
- Probabilistic weights (e.g., 75% for Negotiation, 50% for Proposal) project anticipated inventory consumption over 30, 60, and 90-day horizons.
- Demand forecasts are exported via CSV to warehouse managers for supplier purchase ordering.
