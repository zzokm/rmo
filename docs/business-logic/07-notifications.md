# 07 - Role-Targeted Notifications

RMO implements an asynchronous, role-targeted notification system (`rmo_notifications_v1`) to prevent inter-departmental bottlenecks.

---

## 1. Notification Model & Dispatch API

Notifications are managed via `src/lib/notifications.ts`:
- Each notification carries:
  - `id`: Unique identifier (e.g., `NOTIF-001`).
  - `targetRole`: The role entitled to receive the alert (e.g., `Sales Manager`, `Legal & Compliance`, `Warehouse Coordinator`, `Finance Analyst`).
  - `title`: Short descriptive headline.
  - `message`: Contextual explanation.
  - `severity`: `'info' | 'warning' | 'urgent' | 'success'`.
  - `createdAt`: ISO timestamp.
  - `read`: Boolean flag.
  - `actionUrl`: Deep link directing user straight to the affected record (e.g., `/approvals?id=APP-003`, `/legal?quoteId=QUO-004`).

### Dispatch & Resolution Lifecycle
- `notify({ targetRole, title, message, ... })`: Dispatches an alert to all users belonging to the designated target role.
- `resolveFor(targetRole, actionUrl)`: Automatically marks related notifications as resolved once the required action (such as approving a discount or clearing a legal review) has been completed.

---

## 2. Notification Center Interface

- **Header Bell Icon**:
  - Displays dynamic unread badge with exact count of unread notifications for the active user's role.
  - Clicking opens the full split-pane notification modal.
- **Split-Pane Layout**:
  - Left pane: Filterable list of notification items with unread indicators and timestamps.
  - Right pane: Detailed view displaying full message text, deep-link action button, and "Mark as Read / Unread" toggle.
