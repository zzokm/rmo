# RMO Corporate Design System & Architecture Specification

**Platform:** Ridgeline Mountain Outfitters (RMO) — Revenue & Sales Operations (`S&RO`)  
**Scope:** Canonical visual tokens, typography, layout shell, interactive components, route specifications, and responsive/accessibility standards across all 10 application routes.  
**Design Sources:** `corporate.json` (Figma Design System Export), `src/app/globals.css`, `src/app/layout.tsx`, `src/components/**`, and `src/app/**/page.tsx`.

---

## 1. Brand & Visual Identity

Ridgeline Mountain Outfitters operates an enterprise Revenue & Sales Operations platform built around a disciplined outdoor-heritage palette: high-contrast Forest Pine actions, neutral Stone/Canvas surfaces for data density, and muted semantic tints for compliance and warehouse gating.

### 1.1 Core Brand & Surface Tokens

Defined in `src/app/globals.css` (`@theme`) and `corporate.json` (`Screen / 01 / Brand Foundations`):

| Token Name | CSS Variable / Key | Hex | Usage |
| :--- | :--- | :--- | :--- |
| **Forest Pine (Primary)** | `--color-rmo-primary` | `#2A5D34` | Primary CTAs, active H1 brand titles, sidebar background, chart lead series, focus accents |
| **Forest Pine Hover** | — | `#224B2A` / `#1F4727` | Hover states on primary `#2A5D34` buttons |
| **Forest Pine Deep** | — | `#1C3E23` | Active sidebar navigation pill, collapsed icon container, login badge backdrop |
| **Forest Pine Border** | — | `#234D2B` | Desktop/mobile sidebar right border and footer divider |
| **Sage Olive (Secondary)** | `--color-rmo-secondary` | `#828C6F` | Secondary chart series, Kanban default column headers, placeholder icons, secondary borders |
| **Deep Olive** | — | `#495D43` | Legal review notice foreground text |
| **Warm Sandstone (Accent)** | `--color-rmo-accent` | `#D9C3A6` | Brand emblem highlights, login showcase metadata, tertiary chart series, avatar accents |
| **Sandstone Highlight** | — | `#D0B694` | Selected/priority Kanban deal card fill (`OPP-001`) |
| **Canvas (Background)** | `--color-rmo-bg` / `--background` | `#F4F5F4` | App shell background, auth gate backdrop, disabled/subtle input fills |
| **Stone Surface** | `--color-rmo-surface` | `#E1E3DE` | Table headers, alternating row tint (`#E1E3DE/60`), inactive/disabled controls, policy callouts |
| **Stone Hover** | — | `#E8EAE5` | Inactive tab pill hover background |
| **Ink (Foreground)** | `--color-rmo-ink` / `--foreground` | `#252925` | Primary body copy, headings, table text, secondary outline button borders |
| **Muted Ink** | — | `#53604F` / `#656665` | Subtitles, helper copy, timestamps, breadcrumb parent segments, empty-state text |
| **Card Surface** | — | `#FFFFFF` | Elevated cards, modals, sticky header, active form controls |
| **Structural Border** | — | `#D1D6CD` | Standard `1px` border for cards, inputs, tables, and dividers |
| **Frame Border** | — | `#A3AA9B` | Outer design-system frame stroke (`corporate.json`) |

### 1.2 Semantic Status Tokens

| Semantic Role | Foreground Ink | Surface Fill | Border | Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Success / Verified** | `#2A5D34` | `#E5EDE1` / `#EEF6F0` | `#C4DCBE` / `#CBE4D1` | Approved prices, Warehouse connected, prerequisites cleared, positive badges |
| **Warm Warning / Pending** | `#735020` (`#B45309` in `Badge`) | `#F0E7D8` (`#FEF8ED`) | `#E8D2B2` (`#FDE68A`) | Pending manager review, unverified stock, conversion-blocked header pills |
| **Error / Blocked / Danger** | `#A12F2F` (`#B91C1C` in `Badge`) | `#F9E9E6` (`#FEF2F2`) | `#F2C6C0` (`#FECACA`) | Unmet prerequisites, validation errors, expired promos, unread bell count badge |
| **Information** | `#0369A1` (`Badge`) / `#2A5D34` | `#F0F9FF` / `#E5EDE1` | `#BAE6FD` / `#C5D8BF` | Qualified lead badges, Legal Boundary & Marketing ownership callouts |

### 1.3 Brand Assets & Elevation

- **Logos (`public/`):**
  - `public/rmo-logo-white.png`: Transparent white wordmark/emblem used on `#2A5D34` surfaces (sidebar header, desktop login showcase).
  - `public/rmo-logo-dark.png`: Transparent dark wordmark/emblem used on `#FFFFFF`/`#F4F5F4` surfaces (auth gate card, mobile/tablet login header).
- **App Icons (`src/app/`):**
  - `src/app/icon.svg` and `src/app/favicon.ico`: Bespoke RMO mountain ridge emblem in `#2A5D34` (container), `#D9C3A6` (ridge silhouette & underline), and `#F4F5F4` (peak highlights).
- **Radius Scale:** `4px` (micro pills, progress bars), `6px` (buttons, inline status tags, inner table frames), `8px` (cards, inputs, dropdowns, Kanban columns), `10px–16px` (`rounded-xl`/`rounded-2xl` modals, search overlay, login cards), `9999px` (circular avatars, `Badge` pills).
- **Elevation Scale (`corporate.json`):**
  - **Low:** `0 1px 4px 0 rgba(37, 41, 37, 0.08)` (`#25292514` / Tailwind `shadow-xs`) — Sticky header, cards with subtle lift.
  - **Medium:** `0 4px 12px 0 rgba(37, 41, 37, 0.12)` (`#2529251f` / Tailwind `shadow-sm`–`shadow-lg`) — Filter dropdowns, notification/profile popovers, Sonner toasts.
  - **High:** `0 12px 24px 0 rgba(37, 41, 37, 0.18)` (`#2529252e` / Tailwind `shadow-2xl`) — Universal search overlay, modals, mobile slide-over drawer.
- **Spacing Scale:** `4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48 · 64 px`.

---

## 2. Typography System

Configured in `src/app/layout.tsx` using `next/font/google` and mapped in `src/app/globals.css`:

- **UI & Data Font (`--font-sans`):** `Inter` — default body, tables, inputs, buttons, badges, and numeric readouts (`tabular-nums` alignment on currency/metrics).
- **Heading & Display Font (`--font-heading`):** `Source Sans 3` (`--font-source-sans`) — display statements, page/auth headings, and form labels on `/login` and auth gate.

### 2.1 Type Scale

| Role | Font Family | Size (Mobile → Desktop) | Weight | Line Height | Color / Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Display / Hero** | `Source Sans 3` | `36px` → `42px` (`text-4xl xl:text-[42px]`) | `700` (Bold) | `1.15` (`~48px`) | `#FFFFFF` on `/login` showcase; `-0.02em` (`tracking-tight`) |
| **Page Title (`H1`)** | `Inter` / `Source Sans 3` | `24px` → `28px` (`text-[24px] sm:text-[28px]`) | `700` (Bold) | `1.25` (`32px–36px`) | `#2A5D34` on operational routes; `#252925` on Negotiations, Budget, Reports |
| **KPI Metric Value** | `Inter` | `20px` → `28px` (`text-[20px] xs:text-[24px] lg:text-[28px]`) | `700` (Bold) | `1.0` (`leading-none`) | `#252925`, `tracking-tight`, truncated cleanly inside fixed-height cards |
| **Section Heading (`H2`/`H3`)** | `Inter` | `16px` → `18px` (`text-[16px] sm:text-[18px]`) | `700` (Bold) | `24px–28px` | `#252925` for card headers, modals, and summary panels |
| **Sub-heading / Card Label (`H4`)** | `Inter` | `14px` (`text-[14px]`) | `500` / `700` | `20px` | `#252925` for table card headers and timeline headers |
| **Body / Inputs / Table Cells** | `Inter` | `13px`–`14px` (`text-[13px]` / `text-[14px]`) | `400`–`500` | `20px` | `#252925`; form labels consistently `13px` `font-medium` |
| **Table Headers** | `Inter` | `13px` (`text-[13px]`) | `500` (Medium) | `20px` | `#252925` inside `h-[35px]` or `h-[38px]` `#E1E3DE` header bars |
| **Captions & Helper Text** | `Inter` | `11px`–`12px` (`text-[11px]` / `text-[12px]`) | `400` (Regular) | `16px` | `#656665` for metadata, audit logs, and field hints |
| **Badges & Pills** | `Inter` | `11px`–`12px` | `500`–`600` | `16px` | Semantic foreground/background pairs; uppercase tracking `0.05em–0.2em` only on eyebrow labels |

---

## 3. Layout Shell & Navigation Standards

### 3.1 Application Shell (`src/components/layout/Shell.tsx`)

- **Viewport Frame:** `h-screen w-screen bg-[#f4f5f4] flex overflow-hidden`.
- **Main Content Pane:** `flex-1 flex flex-col min-w-0 h-screen overflow-y-auto overflow-x-hidden`.
- **Content Container:** Every protected route wraps page content in `w-full max-w-[1144px] mx-auto px-3 sm:px-5 py-4`.

### 3.2 Desktop Collapsible Sidebar (`src/components/layout/Sidebar.tsx`)

- **Visibility:** Desktop only (`hidden lg:flex`, `>= 1024px`).
- **Dimensions & Persistence:**
  - Expanded: `256px` (`lg:w-[256px]`, default).
  - Collapsed: `76px` (`lg:w-[76px]`).
  - Smooth transition (`transition-all duration-200`) persisted via `Shell` context (`isSidebarCollapsed`, `toggleSidebarCollapsed`) and `localStorage` (`rmo_sidebar_collapsed`).
- **Behavior:**
  - Top `<Menu />` button toggles collapsed/expanded state.
  - Collapsed state hides text labels, centers `16px` (`w-4 h-4`) Lucide navigation icons with `aria-label`/`title` and hover tooltips, switches the top wordmark to a compact RMO mark, preserves the `#1C3E23` active pill highlight, and condenses the footer to a `User` icon + logout action (`clearStoredAuth()` → `/login` + Sonner toast).
- **Primary Navigation Order (9 Routes):**
  1. Dashboard (`/`)
  2. Leads (`/leads`)
  3. Opportunities (`/opportunities`)
  4. Quotations (`/quotations`)
  5. Negotiations (`/negotiations`)
  6. Annual Budget & Tracking (`/budget`)
  7. Sales Orders (`/sales-orders`)
  8. Price Lists (`/price-lists`)
  9. Reports (`/reports`)

### 3.3 Mobile Slide-Over Drawer (`< 1024px`)

- Triggered from the sticky `Header` hamburger button (`lg:hidden`).
- Renders a `fixed inset-0 z-50` overlay with `bg-black/60 backdrop-blur-xs` backdrop and a `w-[270px] max-w-[85vw]` drawer hosting full expanded `Sidebar` (`isMobile`, `onCloseMobile`) with an `<X />` close button. Desktop collapse state never shrinks the mobile drawer.

### 3.4 Sticky Header & Clickable Breadcrumbs (`src/components/layout/Header.tsx`)

- **Geometry:** `h-16` (`64px`), `sticky top-0 z-30 bg-white border-b border-[#e1e3de] px-3 sm:px-6 lg:px-8`.
- **Clickable Breadcrumbs:** Every breadcrumb segment renders as a clickable `<Link>` with hover underline mapped to its canonical route (e.g., `Sales` → `/`, `Workspace` → `/leads`, `Quotations` → `/quotations`, `QUO-001` → `/quotations`, `OPP-001 Summit Adventures` → `/opportunities`).
- **Right Controls:**
  1. **Universal Search (`w-36 sm:w-64 md:w-80 lg:w-96`):** Live cross-entity search across Leads, Opportunities, Quotations, Sales Orders, and Approved Products in a `sm:w-[460px]` categorized dropdown (`z-50`).
  2. **Notification Bell:** Displays numeric unread badge (`unreadCount`, hidden at `0`) and opens popover + split-pane modal (Section 4.6).
  3. **User Profile Menu:** Displays `auth.name`, `auth.email`, `auth.role`, `auth.branch`, and `Switch User / Sign Out` (calling `clearStoredAuth()` before navigating to `/login`).

### 3.5 Back Button & Controlled Workflow Stepper (`src/components/layout/PageFlowBar.tsx`)

Rendered at the top of `<main>` on all 9 protected pages:

- **Standardized `← Back` Button:** Calls `router.back()` with a deterministic per-route fallback when no prior in-app history exists (e.g., `/negotiations` → `/quotations`, `/quotations` → `/opportunities`, `/opportunities` → `/leads`, `/leads` → `/`, `/sales-orders` → `/negotiations`, utility pages → `/`).
- **Controlled Commercial Flow Stepper:** Interactive 5-stage progress strip (`Leads` → `Opportunities` → `Quotations` → `Negotiations` → `Sales Orders`) highlighting the active stage in `#2A5D34` with completed/upcoming states in `#E1E3DE` / `#D1D6CD`, paired with contextual quick links (`Dashboard`, `Price Lists`, `Budget`, `Reports`) that wrap cleanly at `375px`.

---

## 4. Component Standards

### 4.1 Cards & Containers

- **Standard Card:** `bg-white rounded-[8px] border border-[#d1d6cd]` with `p-4 sm:p-5` padding (`p-5` on dashboard charts, `p-4 sm:p-6` on Budget sub-tabs).
- **Table Card:** `bg-white rounded-[8px] border border-[#d1d6cd] overflow-hidden` with a `px-4 py-3 border-b border-[#d1d6cd]` header strip when titled.
- **Policy / Notice Boxes:**
  - Neutral policy note: `bg-[#e1e3de] rounded-[8px] p-4 text-[12px] text-[#252925]`.
  - Verified / Legal / Info callout: `bg-[#e5ede1] border border-[#c5d8bf] rounded-[8px] p-3.5 text-[12px] text-[#2a5d34]`.

### 4.2 Form Inputs, Selects & Dropdowns

- **Standard Input / Dropdown Trigger:** `w-full h-[38px] bg-white border border-[#d1d6cd] rounded-[8px] px-3 text-[13px] text-[#252925] outline-none focus:border-[#2a5d34]` (with `placeholder:text-[#656665]`).
- **Disabled / Read-only Input:** `bg-[#e1e3de]` (Quotations locked metadata) or `bg-[#f4f5f4]` (Leads/Opportunities auto fields) with `border-[#d1d6cd]`.
- **Validation Error Input:** `border-[#a12f2f]` with `11px` `text-[#a12f2f]` helper message directly below.
- **Custom Select Popover:** `bg-white border border-[#d1d6cd] rounded-[8px] shadow-lg py-1 z-30`; active option uses `text-[#2a5d34] font-semibold bg-[#e1e3de]/30` + trailing `<Check />`.
- **Login Inputs:** Elevated `h-11 rounded-xl border-[#E1E3DE] bg-[#F4F5F4]/60 focus:bg-white focus:border-[#2A5D34] focus:ring-2 focus:ring-[#2A5D34]/20`.

### 4.3 Buttons & Tab Pills

- **Primary Button:** `bg-[#2a5d34] hover:bg-[#224b2a] text-white rounded-[6px] text-[13px] font-medium` (or `font-semibold`), `px-4 py-1.5` / `px-4 py-2`. Disabled state: `bg-[#e1e3de] text-[#828c6f] cursor-not-allowed`.
- **Secondary / Outline Button:** `bg-white border border-[#252925]` (standard action bar) or `border-[#d1d6cd]` (modal cancel) or `border-[#2a5d34] text-[#2a5d34] hover:bg-[#eef6f0]` (inline stage action), `rounded-[6px] text-[13px] font-medium`.
- **Tab Pills:** `px-3 py-1 rounded-[6px] text-[13px] font-medium shrink-0`; active `bg-[#e1e3de] font-semibold text-[#252925]` (or `border-[#2a5d34] bg-[#e5ede1] text-[#2a5d34]` on Budget), inactive `hover:bg-[#e8eae5]`.

### 4.4 Data Tables

- **Wrapper:** Every table MUST sit inside `<div className="overflow-x-auto w-full">` with an explicit `min-w-[480px]`–`min-w-[650px]` on `<table>` so columns never crush on `375px` viewports and the document body never overflows horizontally.
- **Header Row:** `bg-[#e1e3de] text-[#252925] font-medium h-[35px]` (or `h-[38px]` on Quotations); sticky headers (`sticky top-0 z-10`) inside vertically bounded tables (`max-h-[245px]` / `max-h-72`).
- **Body Rows & Striping:** `divide-y divide-[#d1d6cd] text-[#252925]`, alternating zebra striping `bg-[#e1e3de]/60` on odd rows (`idx % 2 === 1`, standardized across Price Lists and Reports), hover `hover:bg-[#f4f5f4]`, total/summary footer row `bg-[#e5ede1] font-bold`.

### 4.5 Status Badges (`src/components/ui/Badge.tsx` & Inline Tags)

- **`<Badge />` Component:** Pill-shaped (`rounded-full border`), optional `dot`, sizes `sm` (`px-2 py-0.5 text-xs`) and `md` (`px-2.5 py-1 text-xs font-medium`), supporting tones: `neutral`, `success`, `warning`, `error`, `info`, `primary`.
- **Inline Status Tags:** `rounded-[4px]` or `rounded-[6px]` `px-2.5 py-0.5 text-[12px] font-medium` using semantic pairs (`#e5ede1`/`#2a5d34`, `#f0e7d8`/`#735020`, `#f9e9e6`/`#a12f2f`, `#e1e3de`/`#252925`).

### 4.6 Sonner Toast System (`src/components/ui/Toast.tsx`)

- Backed by `sonner` (`<Toaster position="bottom-right" richColors closeButton />`) mounted inside `ToastProvider`.
- Public API preserved via `useToast()`: `toast(title, { message?: string, type?: 'success' | 'error' | 'info' })`.
- RMO styling overrides:
  - Base toast: `rounded-xl border border-[#E1E3DE] shadow-lg bg-[#F4F5F4] text-[#252925] font-sans`.
  - Success: `!bg-[#F4F5F4] !border-[#2A5D34]/35` with `#2A5D34` icon.
  - Error: `!bg-[#FEF2F2] !border-[#A12F2F]/35` with `#A12F2F` icon.
  - Info: `!bg-white !border-[#E1E3DE]` with `#2A5D34` icon.

### 4.7 Split-Pane Notifications Modal & Unread Badge

- **Data Model (`NotificationItem`):** `id`, `title`, `summary`, `content`, `category` (`'Quotations' | 'Warehouse' | 'Leads' | 'Opportunities' | 'Budget' | 'Sales Orders' | 'Negotiations'`), `timestamp`, `unread`, `actor`, `entityId`, `targetRoute`. Persisted in `localStorage` (`rmo_notifications_v1`), seeded with 8 notifications (5 unread, 3 read) using **Warehouse / Warehousing** terminology.
- **Bell Badge & Popover (`Header.tsx`):** Red unread counter badge (`#A12F2F`) on the Bell icon showing exact `unreadCount` (hidden when `0`). Popover provides `All` / `Unread` / `Read` filter tabs and `Mark all as read`.
- **Split-Pane Modal (`fixed inset-0 z-50`):** Clicking any notification marks it read immediately (`markNotificationRead(id)`), updates the badge count in real time, and opens the modal:
  - **Left Pane (~38% width on desktop):** Filter selector (`All`, `Unread`, `Read`) + compact scrollable rows (title, category badge, timestamp, unread indicator dot).
  - **Right Pane (~62% width on desktop):** Full notification content, timestamp, category/department, actor, entity ID pill, read-status badge, and an `Open in <Section> →` deep-link button that navigates to `targetRoute` and closes the modal. Stacks vertically on `< 768px` mobile without overflow.

### 4.8 Strict Auth Gate & Modern Login Standard

- **Strict Guard (`storage.ts`, `useStorage.ts`, `AppWrapper.tsx`):**
  - `getStoredAuth()` returns `null` when `rmo_auth_user` is absent (never auto-seeds a session).
  - `SERVER_SNAPSHOT.auth` initializes as `null`.
  - For any route where `pathname !== '/login'`, if `!mounted || !auth`, `AppWrapper` runs `router.replace('/login')` and renders a centered `data-auth-gate="true"` card (`/rmo-logo-dark.png`, `#2A5D34` spinner, `"Protected Revenue & Sales Operations Workspace"`) without mounting protected page trees.
- **Modern Login (`src/app/login/page.tsx`):**
  - Desktop split layout (`lg:w-[46%] xl:w-[48%]` `#2A5D34` brand showcase with ridgeline contour SVG + Warehouse & Logistics / Pipeline highlights) and right `#FFFFFF` `max-w-[420px]` `rounded-2xl` sign-in card.
  - Includes `Sales Representative` (`s.ahmed@rmo.com`) and `Sales Manager` (`m.vance@rmo.com`) quick role-fill pills, corporate email input, password field with show/hide eye toggle, and `button[type="submit"]`.

---

## 5. Page-by-Page Specification (All 10 Routes)

### 5.1 Department Naming Standard (Warehouse / Warehousing)

All legacy `SCM` terminology is retired across UI copy, identifiers, CSV exports (`src/lib/export-warehouse.ts` exporting `exportWarehouseDemandForecast` and `WarehouseExportOptions`), notification feeds, and reports. Standard terms are **Warehouse**, **Warehousing**, and **Warehouse & Logistics**.

### 5.2 Route Matrix

| Route | Title / Breadcrumb | Primary Layout & Functional Specification |
| :--- | :--- | :--- |
| **`/login`** | Sign In (`Public`) | Unauthenticated entry point. Desktop 2-column Forest Pine showcase + elevated sign-in card; stacked card with `/rmo-logo-dark.png` on mobile/tablet. Role preset pills, password visibility toggle, `setStoredAuth()`, Sonner confirmation, redirect to `/`. |
| **`/`** | `Sales Performance Dashboard`<br>`Sales / Dashboard` | `PageFlowBar` + 4-column `DashboardFilters` (`Date Range`, `Branch`, `Product Line`, `Sales Representative`) + 6-card `MetricCards` grid (`2→3→6` cols) + 3-column `ProductBranchCharts` (Recharts BarChart, Recharts Donut PieChart, horizontal stage bars) + 8/4 `RepQuotaTable` & `Pipeline Forecast` card (`Export for Warehouse` CSV trigger). |
| **`/leads`** | `Leads`<br>`Workspace / Leads` | `PageFlowBar` + `+ New Lead` scroll-to-form CTA + 5 status filter tabs (`All`, `New`, `Assigned`, `Qualified`, `Converted`) + 3 filter controls + 8/4 split: `Lead records` scrollable table (left) & inline `Capture a new lead` form with live email/phone validation (left), paired with `Lead Details`, `Status Log`, and `Assign / Reassign` modal (right). |
| **`/opportunities`** | `Opportunities`<br>`Workspace / Opportunities` | `PageFlowBar` + `Kanban / List` segmented toggle. Kanban renders a horizontally scrollable 6-column drag-and-drop board (`New`, `Qualified`, `Proposal`, `Negotiation` [#2A5D34 header], `Closed Won`, `Closed Lost`); List renders a searchable 7-column table. Below sits `Opportunity Details` (4-field grid, stage transition with mandatory `Closed Lost reason`, `Stage history` log, `Save details`). |
| **`/quotations`** | `Quotation Management`<br>`Quotations / QUO-001` | `PageFlowBar` + title with status badge + 4-col metadata row (`QUO-001`, `OPP-001`, mutable `Quotation Status`, `Revision 2`) + 3-col customer/price-list/discount row + `Active product catalog` picker + `$2,500` promo threshold notice + 8/4 split: editable Line Items table, **Warehouse** stock availability banner (`Warehouse Unavailable` / `Retry Warehouse` → `Warehouse Connected`), Policy Notes (left) and `Quotation Summary` (right) + 6-button bottom action bar (`Add Product`, `Save Draft`, `Check Warehouse Availability`, `Calculate Total`, `View Revisions`, `Send Quotation`). |
| **`/negotiations`** | `Negotiation Management`<br>`Negotiations / QUO-001 · OPP-001 Summit Adventures` | `PageFlowBar` + 8/4 split: `Negotiation History` read-only table + `Review Status` card with `Legal Boundary` callout (left), and `Record Revision` form (right). `Mark Accepted and Send to Closing` unlocks at `>= 3` rounds, marking `QUO-001` Accepted and `OPP-001` Closed Won. |
| **`/budget`** | `Annual Budget Request & Tracking`<br>`Sales / Annual Budget & Tracking` | `PageFlowBar` + 3 tabs (`Budget Request`, `Approval Status`, `Approval Details`). Default tab displays 2-column `Submit Budget Request` form (left) and read-only `Finance Approval` card with `Refresh Approval Status` + Finance Cost Control warning (right). **Legacy bottom footer is removed.** |
| **`/sales-orders`** | `Sales Orders`<br>`Sales / Sales Orders` | `PageFlowBar` + dual header status pills + 3-col order header (`Sales Order ID`, `Linked Quotation`, `Order Status`) + 8/4 split: `Order Confirmation` 4-item interactive prerequisite checklist (`Customer Acceptance`, `Stock Reserved (Warehouse)`, `S&RO Discount Review`, `Legal Review`), `Warehousing Handover` card, and `SO-002 · Confirmed → Packing` acknowledged card (left); `Cancellation / Refund` form + `Previous Requests` / `Order History` tabs (right). |
| **`/price-lists`** | `Price Lists`<br>`Sales / Price Lists` | `PageFlowBar` + read-only badge + `Approved Prices` / `Promotional Rules` tabs + `Reset filters` button + 4-control filter bar (`Product Search`, `Customer Tier` [`Trade 100%`, `Retail 115%`, `Wholesale 75%`], `Channel`, `Category`) + `#e1e3de]/60` zebra-striped Approved Price List & Promotional Rules tables + Marketing ownership notice. |
| **`/reports`** | `Reports`<br>`Sales / Reports` | `PageFlowBar` + PDF/Filter icon buttons + `Sales Reports` / `Forecast` tabs + 4 filters (`Date Range`, `Branch / Region`, `Product Line`, `Representative`) + `Report Summary` card with inline `Daily Sales Summary Report` strip & zebra-striped metrics table + `Weighted Revenue Forecast` card (`Generate forecast` & `Export for Warehouse` CSV via `exportWarehouseDemandForecast`) + `External report handoffs` card (Finance, Marketing, Warehousing). |

---

## 6. Responsive Breakpoints & Accessibility Rules

### 6.1 Breakpoint Matrix (Verified in `scripts/ci_e2e_verify.py`)

| Tier | Viewport | Layout Behavior |
| :--- | :--- | :--- |
| **Mobile** | `375 × 812` (`< 640px`) | Single-column card/form stacking; 2-column KPI grid (`grid-cols-2`); sidebar hidden behind hamburger drawer (`w-[270px] max-w-[85vw]`); `PageFlowBar` wraps cleanly; Notifications modal stacks vertically; tables & Kanban scroll inside local `overflow-x-auto` containers. |
| **Tablet** | `768 × 1024` (`640px–1023px`, `sm`/`md`) | 2–3 column filter & KPI grids (`sm:grid-cols-2`, `sm:grid-cols-3`); mobile drawer still active (`< lg`); search dropdown anchors right (`sm:w-[460px]`); header breadcrumbs display parent + child segments. |
| **Desktop** | `1024px+` / `1440 × 900` (`lg`/`xl`) | Persistent collapsible sidebar (`256px` / `76px`); 12-column (`8/4`) split grids on Leads, Quotations, Negotiations, Sales Orders, and Rep Quota; 6-column KPI & Kanban grids; split-pane Notifications modal (`38%` / `62%`); `/login` two-panel showcase. |

### 6.2 Overflow, Contrast & Keyboard Accessibility

- **Zero Horizontal Overflow Invariant:** `document.documentElement.scrollWidth <= window.innerWidth` MUST hold on all 10 routes at `375×812`, `768×1024`, and `1440×900`. All `flex`/`grid` parents containing tables or wide charts MUST include `min-w-0`.
- **Contrast Compliance (WCAG AA):**
  - Primary body text `#252925` on `#FFFFFF` (`14.7:1`) and `#F4F5F4` (`13.5:1`).
  - White `#FFFFFF` on Forest Pine `#2A5D34` (`7.8:1`).
  - Error `#A12F2F` on `#F9E9E6` (`5.9:1`) and Warning `#735020` on `#F0E7D8` (`6.0:1`).
- **Focus & Semantics:**
  - Interactive inputs and buttons define visible focus boundaries (`focus:border-[#2a5d34]`, `focus:outline-none focus:ring-2 focus:ring-[#2A5D34]/20`).
  - Icon-only buttons (sidebar toggle, mobile menu open/close, password eye toggle, notification bell, profile trigger, modal close) MUST provide descriptive `aria-label` (and `aria-expanded` on custom dropdown triggers).
  - Semantic landmarks (`<aside>`, `<header>`, `<main>`, `<nav>`) and native `<form onSubmit>` / `button[type="submit"]` ensure predictable keyboard navigation and Enter-key submission.
