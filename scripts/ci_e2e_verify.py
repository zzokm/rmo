import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE_URL = os.environ.get("TEST_URL", "http://localhost:3000").rstrip("/")
ROOT_DIR = Path(__file__).resolve().parent.parent

ROUTES = [
    "/login",
    "/",
    "/leads",
    "/opportunities",
    "/quotations",
    "/negotiations",
    "/sales-orders",
    "/price-lists",
    "/budget",
    "/reports",
    "/approvals",
]

VIEWPORTS = [
    {"name": "mobile_375", "width": 375, "height": 812},
    {"name": "tablet_768", "width": 768, "height": 1024},
    {"name": "desktop_1440", "width": 1440, "height": 900},
]


def is_server_reachable(url: str) -> bool:
    try:
        with urllib.request.urlopen(f"{url}/login", timeout=2) as resp:
            return resp.status == 200
    except (urllib.error.URLError, TimeoutError, OSError):
        return False


def ensure_standalone_assets() -> Path:
    standalone_dir = ROOT_DIR / ".next" / "standalone"
    server_js = standalone_dir / "server.js"
    if not server_js.exists():
        raise RuntimeError(
            f"Standalone server not found at {server_js}. Run 'npm run build' first."
        )

    static_src = ROOT_DIR / ".next" / "static"
    static_dst = standalone_dir / ".next" / "static"
    if static_src.exists() and not static_dst.exists():
        static_dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copytree(static_src, static_dst)

    public_src = ROOT_DIR / "public"
    public_dst = standalone_dir / "public"
    if public_src.exists() and not public_dst.exists():
        shutil.copytree(public_src, public_dst)

    return server_js


def start_local_server() -> subprocess.Popen:
    server_js = ensure_standalone_assets()
    env = os.environ.copy()
    parsed_port = urllib.parse.urlparse(BASE_URL).port
    env.setdefault("PORT", str(parsed_port) if parsed_port else "3000")
    env.setdefault("HOSTNAME", "0.0.0.0")
    proc = subprocess.Popen(
        ["node", str(server_js)],
        cwd=str(ROOT_DIR),
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
    )

    deadline = time.time() + 30
    while time.time() < deadline:
        if proc.poll() is not None:
            output = proc.stdout.read().decode("utf-8", errors="replace") if proc.stdout else ""
            raise RuntimeError(f"Standalone server exited early:\n{output}")
        if is_server_reachable(BASE_URL):
            return proc
        time.sleep(0.5)

    proc.terminate()
    raise RuntimeError(f"Timed out waiting for standalone server at {BASE_URL}")


def check_all_routes_and_viewports(browser) -> None:
    for vp in VIEWPORTS:
        vp_name = vp["name"]
        width = vp["width"]
        height = vp["height"]
        print(f"\n=== Viewport {vp_name} ({width}x{height}) ===")

        context = browser.new_context(viewport={"width": width, "height": height})
        page = context.new_page()

        console_errors: list[str] = []
        page_errors: list[str] = []
        http_errors: list[str] = []

        page.on(
            "console",
            lambda msg, vp_label=vp_name: console_errors.append(
                f"[{vp_label}] console.{msg.type}: {msg.text}"
            )
            if msg.type == "error"
            else None,
        )
        page.on(
            "pageerror",
            lambda err, vp_label=vp_name: page_errors.append(f"[{vp_label}] pageerror: {err}"),
        )
        page.on(
            "response",
            lambda res, vp_label=vp_name: http_errors.append(
                f"[{vp_label}] HTTP {res.status} for {res.url}"
            )
            if res.status >= 400 and res.url.startswith(BASE_URL)
            else None,
        )

        # Verify unauthenticated access to / redirects to /login
        if vp_name == "desktop_1440":
            page.goto(f"{BASE_URL}/", wait_until="networkidle")
            page.wait_for_url("**/login", timeout=10000)
            print(f"[{vp_name}] Unauthenticated / redirected to /login cleanly")

        # Authenticate via /login as Sales Manager (Karim Mansour)
        resp = page.goto(f"{BASE_URL}/login", wait_until="networkidle")
        assert resp is not None and resp.status == 200, f"[{vp_name}] /login returned {resp}"
        prefilled_pw = page.locator("#rmo-login-password").input_value()
        assert prefilled_pw == "", f"[{vp_name}] Login password should not be prefilled, got {prefilled_pw!r}"
        login_overflow = page.evaluate(
            """() => ({
                scrollW: document.documentElement.scrollWidth,
                bodyScrollW: document.body.scrollWidth,
                innerW: window.innerWidth,
            })"""
        )
        assert (
            login_overflow["scrollW"] <= login_overflow["innerW"] + 2
            and login_overflow["bodyScrollW"] <= login_overflow["innerW"] + 2
        ), f"[{vp_name}] /login horizontal overflow: {login_overflow}"
        print(f"[{vp_name}] /login -> HTTP 200, no overflow ({login_overflow['scrollW']} <= {login_overflow['innerW']})")

        page.locator('[data-testid="demo-account-USR-002"]').click()
        page.click('button[type="submit"]')
        page.wait_for_url(f"{BASE_URL}/", timeout=10000)

        for route in ROUTES:
            if route == "/login":
                continue
            r = page.goto(f"{BASE_URL}{route}", wait_until="networkidle")
            assert r is not None and r.status == 200, f"[{vp_name}] {route} returned {r}"
            page.wait_for_timeout(200)

            metrics = page.evaluate(
                """() => ({
                    scrollW: document.documentElement.scrollWidth,
                    bodyScrollW: document.body.scrollWidth,
                    innerW: window.innerWidth,
                })"""
            )
            has_overflow = (
                metrics["scrollW"] > metrics["innerW"] + 2
                or metrics["bodyScrollW"] > metrics["innerW"] + 2
            )
            assert not has_overflow, f"[{vp_name}] {route} horizontal overflow: {metrics}"
            if vp_name == "desktop_1440":
                body_text = page.evaluate("() => document.body.innerText || ''")
                assert not re.search(r"\bscm\b", body_text, re.I), (
                    f"[{vp_name}] {route} leaked legacy 'SCM' terminology in UI text"
                )
            print(f"[{vp_name}] {route:<15} -> HTTP 200, no overflow ({metrics['scrollW']} <= {metrics['innerW']})")

        # Verify external-role workspaces fit cleanly across viewports
        for role_id, ext_route in [("USR-006", "/legal"), ("USR-007", "/warehousing"), ("USR-008", "/finance")]:
            page.locator('[data-testid="user-profile-button"]:visible').first.click()
            page.locator(f'[data-testid="role-switch-{role_id}"]:visible').first.click()
            page.wait_for_url(f"**{ext_route}", timeout=10000)
            page.wait_for_timeout(200)
            ext_metrics = page.evaluate(
                """() => ({
                    scrollW: document.documentElement.scrollWidth,
                    bodyScrollW: document.body.scrollWidth,
                    innerW: window.innerWidth,
                })"""
            )
            assert (
                ext_metrics["scrollW"] <= ext_metrics["innerW"] + 2
                and ext_metrics["bodyScrollW"] <= ext_metrics["innerW"] + 2
            ), f"[{vp_name}] {ext_route} horizontal overflow: {ext_metrics}"
            print(f"[{vp_name}] {ext_route:<15} -> HTTP 200, no overflow ({ext_metrics['scrollW']} <= {ext_metrics['innerW']})")

        # Switch back to Sales Manager for mobile drawer checks
        page.locator('[data-testid="user-profile-button"]:visible').first.click()
        page.locator('[data-testid="role-switch-USR-002"]:visible').first.click()
        page.wait_for_url(f"{BASE_URL}/", timeout=10000)

        if vp_name == "mobile_375":
            # Verify mobile hamburger drawer and modal fit
            page.goto(f"{BASE_URL}/", wait_until="networkidle")
            menu_btn = page.locator('button[aria-label="Open mobile navigation"]')
            assert menu_btn.is_visible(), "Mobile navigation button not visible at 375px"
            menu_btn.click()
            leads_link = page.locator('nav a:visible').filter(has_text="Leads")
            assert leads_link.first.is_visible(), "Leads nav link not visible inside mobile drawer"
            leads_link.first.click()
            page.wait_for_url("**/leads", timeout=10000)

            page.locator('tr:has-text("LEAD-002")').first.click()
            assign_btn = page.locator('button:has-text("Assign / Reassign"):visible').first
            assign_btn.click()
            modal_fit = page.evaluate(
                """() => {
                    const modal = document.querySelector('.fixed.inset-0 .bg-white');
                    if (!modal) return null;
                    const rect = modal.getBoundingClientRect();
                    return { left: rect.left, right: rect.right, innerW: window.innerWidth };
                }"""
            )
            assert modal_fit is not None, "Assign modal did not open on mobile"
            assert (
                modal_fit["left"] >= -2 and modal_fit["right"] <= modal_fit["innerW"] + 2
            ), f"Assign modal overflows mobile viewport: {modal_fit}"
            page.locator('button:has-text("Cancel"):visible').first.click()

            # Verify Notifications Modal fits within mobile 375x812 viewport
            page.locator('[data-testid="notifications-bell"]:visible').first.click()
            page.locator('button:has-text("Open Notifications Center"):visible').first.click()
            notif_modal = page.locator('[data-testid="notifications-modal"]:visible').first
            assert notif_modal.is_visible(), "Notifications modal did not open on mobile"
            notif_fit = page.evaluate(
                """() => {
                    const els = Array.from(document.querySelectorAll('[data-testid="notifications-modal"] > div'));
                    const el = els.find((node) => node.getBoundingClientRect().width > 0);
                    if (!el) return null;
                    const rect = el.getBoundingClientRect();
                    return { left: rect.left, right: rect.right, innerW: window.innerWidth };
                }"""
            )
            assert notif_fit is not None and notif_fit["left"] >= -2 and notif_fit["right"] <= notif_fit["innerW"] + 2, (
                f"Notifications modal overflows mobile viewport: {notif_fit}"
            )
            page.locator('button[aria-label="Close notifications modal"]:visible').first.click()
            print("[mobile_375] Mobile drawer navigation, Assign modal, and Notifications modal fit verified.")

        context.close()

        assert not console_errors, "Console errors detected:\n" + "\n".join(console_errors)
        assert not page_errors, "Uncaught page errors detected:\n" + "\n".join(page_errors)
        assert not http_errors, "HTTP >=400 errors detected:\n" + "\n".join(http_errors)


def check_core_interactions(browser) -> None:
    print("\n=== Core Interactive Flows (desktop 1440x900) ===")
    context = browser.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True)
    page = context.new_page()

    console_errors: list[str] = []
    page_errors: list[str] = []
    page.on(
        "console",
        lambda msg: console_errors.append(f"console.{msg.type}: {msg.text}")
        if msg.type == "error"
        else None,
    )
    page.on("pageerror", lambda err: page_errors.append(f"pageerror: {err}"))

    # 1. Invalid Login Error + Valid Demo Account Login & Dashboard Recharts
    page.goto(f"{BASE_URL}/login", wait_until="networkidle")
    assert page.locator('[data-testid="demo-accounts-panel"]').is_visible(), "Demo accounts panel missing on /login"
    page.locator("#rmo-login-email").fill("k.mansour@rmo.com")
    page.locator("#rmo-login-password").fill("WrongPassword123")
    page.click('button[type="submit"]')
    login_err = page.locator('[data-testid="login-error"]')
    login_err.wait_for(state="visible", timeout=5000)
    assert "Invalid email or password" in login_err.inner_text(), "Invalid credentials error not displayed"
    assert "/login" in page.url, "Invalid login unexpectedly navigated away from /login"
    print("[interaction] Invalid login error verified")

    page.locator('[data-testid="demo-account-USR-002"]').click()
    page.click('button[type="submit"]')
    page.wait_for_url(f"{BASE_URL}/", timeout=10000)
    page.wait_for_selector(".recharts-responsive-container", timeout=10000)
    charts_count = page.locator(".recharts-responsive-container").count()
    assert charts_count >= 2, f"Expected >=2 Recharts containers, found {charts_count}"
    print(f"[interaction] Dashboard rendered {charts_count} Recharts containers")

    # 1b. Real Dashboard KPIs, dynamic filter recomputation, and targets
    rev_val = page.locator('[data-testid="kpi-card-revenue-value"]').inner_text().strip()
    csat_val = page.locator('[data-testid="kpi-card-csat-value"]').inner_text().strip()
    stage_conv_val = page.locator('[data-testid="kpi-card-stage-conversion-value"]').inner_text().strip()
    assert rev_val == "$25,230", f"Expected computed Revenue $25,230, got {rev_val}"
    assert csat_val == "90.0%", f"Expected seeded CSAT 90.0%, got {csat_val}"
    assert stage_conv_val == "25.0%", f"Expected Stage Conversion 25.0%, got {stage_conv_val}"
    assert "Target ≥25%" in page.locator('[data-testid="kpi-card-stage-conversion"]').inner_text()
    assert "Target ≥88%" in page.locator('[data-testid="kpi-card-csat"]').inner_text()
    assert "Target ≥100%" in page.locator('[data-testid="kpi-card-quota"]').inner_text()

    # Filter by Representative -> Alex Morgan and verify KPIs recompute dynamically
    page.locator('button:has-text("All representatives")').click()
    page.locator('button:has-text("Alex Morgan")').first.click()
    page.wait_for_timeout(150)
    filtered_rev = page.locator('[data-testid="kpi-card-revenue-value"]').inner_text().strip()
    assert filtered_rev != rev_val, f"Expected Revenue to recompute when filtering by Alex Morgan, stayed {filtered_rev}"
    page.locator('button:has-text("Alex Morgan")').first.click()
    page.locator('button:has-text("All representatives")').first.click()
    page.wait_for_timeout(150)
    print("[interaction] Computed Dashboard KPIs & dynamic filter recomputation verified")

    # 2. Header universal search
    search_input = page.locator('header input[placeholder*="Search"]')
    search_input.fill("QUO-001")
    assert page.locator("text=Quotations").first.is_visible(), "Header search did not show Quotations"
    search_input.fill("Maya")
    maya_result = page.locator("text=Maya Chen").first
    assert maya_result.is_visible(), "Header search did not show Maya Chen"
    maya_result.click()
    page.wait_for_url("**/leads", timeout=10000)
    print("[interaction] Universal header search navigation verified")

    # 3. Leads status control, validation, Unqualified reason, create + assign + auto-convert
    page.locator('tr:has-text("LEAD-002")').first.click()
    status_select = page.locator('[data-testid="lead-status-select"]')
    assert status_select.is_visible(), "Lead status control missing for Sales Manager"
    status_select.select_option("Contacted")
    assert "Contacted" in page.locator('[data-testid="lead-status-badge"]').inner_text(), "Lead status did not update to Contacted"
    assert page.locator("text=Status: Assigned → Contacted").first.is_visible(), "Status log entry missing for Contacted"

    # Missing-field qualification rejection + Unqualified reason requirement
    page.locator('input[placeholder="e.g. name@domain.com"]').fill("incomplete@vertexridge.com")
    lead_name_input = page.locator('div:has(> label:has-text("Lead Name")) > input')
    lead_name_input.fill("Incomplete Lead")
    est_value_input = page.locator('div:has(> label:has-text("Estimated value")) > input')
    est_value_input.fill("0")
    page.locator('button:has-text("Create Lead")').click()
    assert page.locator("text=Incomplete Lead").first.is_visible(), "Incomplete lead not created"

    page.locator('[data-testid="lead-status-select"]').select_option("Qualified")
    status_err = page.locator('[data-testid="lead-status-error"]')
    assert status_err.is_visible() and "estimated value" in status_err.inner_text().lower(), (
        "Missing-field qualification rejection error not shown"
    )
    assert "New" in page.locator('[data-testid="lead-status-badge"]').inner_text(), (
        "Incomplete lead status changed despite failed qualification"
    )

    page.locator('[data-testid="lead-status-select"]').select_option("Unqualified")
    page.locator('[data-testid="confirm-unqualified-button"]').click()
    assert page.locator('[data-testid="lead-status-error"]').is_visible(), (
        "Empty Unqualified reason was not rejected"
    )
    page.locator('[data-testid="unqualified-reason-input"]').fill("Outside service territory")
    page.locator('[data-testid="confirm-unqualified-button"]').click()
    assert "Unqualified" in page.locator('[data-testid="lead-status-badge"]').inner_text(), (
        "Lead status did not update to Unqualified"
    )
    assert page.locator("text=Outside service territory").first.is_visible(), (
        "Unqualified reason not recorded in status log"
    )

    # Create complete lead, assign, and auto-convert via Qualified status
    page.locator('input[placeholder="e.g. name@domain.com"]').fill("marcus.vance@vertexridge.com")
    lead_name_input.fill("Vertex Ridge Alpine")
    est_value_input.fill("$3,600")
    page.locator('button:has-text("Create Lead")').click()
    assert page.locator("text=Vertex Ridge Alpine").first.is_visible(), "Created lead not visible"

    page.locator('button:has-text("Assign / Reassign")').first.click()
    page.locator('.fixed.inset-0 div:has-text("Jordan Lee")').last.click()
    page.locator('.fixed.inset-0 button:has-text("Confirm Assignment")').click()
    assert page.locator("text=Jordan Lee").first.is_visible(), "Lead reassignment not reflected"

    # Setting Qualified auto-converts to Opportunity in stage New, marks Converted + read-only
    page.locator('[data-testid="lead-status-select"]').select_option("Qualified")
    assert "Converted · read-only" in page.locator('[data-testid="lead-status-badge"]').inner_text(), (
        "Auto-converted lead not marked Converted · read-only"
    )
    assert page.locator('[data-testid="lead-status-select"]').count() == 0, (
        "Status control should be hidden on read-only Converted lead"
    )
    assert page.locator('[data-testid="assign-lead-button"]').count() == 0, (
        "Assign button should be hidden on read-only Converted lead"
    )
    opp_link = page.locator('a:has-text("Opportunity OPP-")').first
    opp_link.wait_for(state="visible", timeout=5000)
    opp_link.click()
    page.wait_for_url("**/opportunities", timeout=10000)
    assert page.locator('a:has-text("View LEAD-")').first.is_visible(), (
        "Bidirectional lead link missing on converted Opportunity"
    )
    assert page.locator('text=Stage History').first.is_visible(), "Stage History missing on Opportunity"
    assert page.locator('div:has-text("New ·")').first.is_visible(), (
        "Converted Opportunity should start in stage New"
    )
    print("[interaction] Lead status control, validation, Unqualified reason, and Qualified auto-convert verified")

    # 4. Opportunities Kanban + List toggle & Pipeline Stage Rules (Issue #8)
    page.goto(f"{BASE_URL}/opportunities", wait_until="networkidle")
    assert page.locator("text=Negotiation").first.is_visible(), "Opportunities Kanban column missing"
    page.locator('button:has-text("List")').click()
    assert page.locator('input[placeholder="Search opportunities..."]').is_visible(), "List view not active"
    page.locator('button:has-text("Kanban")').click()

    # 4a. Forward 1-step enforcement (OPP-002 starts in New)
    page.locator('[data-testid="kanban-card-OPP-002"]').click()
    page.locator('[data-testid="requested-stage-select"]').select_option("Proposal")
    page.locator('[data-testid="update-stage-button"]').click()
    err_banner = page.locator('[data-testid="stage-transition-error"]')
    err_banner.wait_for(state="visible", timeout=5000)
    assert "one stage at a time" in err_banner.inner_text(), f"Expected 1-step error, got {err_banner.inner_text()}"
    assert page.locator('[data-testid="kanban-column-New"] [data-testid="kanban-card-OPP-002"]').count() == 1

    # Valid 1-step forward move: New -> Qualified
    page.locator('[data-testid="requested-stage-select"]').select_option("Qualified")
    page.locator('[data-testid="update-stage-button"]').click()
    assert page.locator('[data-testid="kanban-column-Qualified"] [data-testid="kanban-card-OPP-002"]').count() == 1
    history_text = page.locator('[data-testid="stage-history-list"]').inner_text()
    assert "New → Qualified" in history_text, f"Real stage history missing 'New → Qualified': {history_text}"

    # 4b. Closed Won / Closed Lost reachable ONLY from Negotiation
    page.locator('[data-testid="requested-stage-select"]').select_option("Closed Won")
    page.locator('[data-testid="update-stage-button"]').click()
    err_banner.wait_for(state="visible", timeout=5000)
    assert "only reachable from Negotiation" in err_banner.inner_text()
    assert page.locator('[data-testid="kanban-column-Qualified"] [data-testid="kanban-card-OPP-002"]').count() == 1

    # 4c. Kanban drag into Closed Lost prompts for reason; Cancel leaves stage unchanged; Confirm appends reason
    page.locator('[data-testid="kanban-card-OPP-007"]').drag_to(page.locator('[data-testid="kanban-column-Closed Lost"]'))
    lost_modal = page.locator('[data-testid="closed-lost-modal"]')
    lost_modal.wait_for(state="visible", timeout=5000)
    page.locator('[data-testid="closed-lost-modal-cancel"]').click()
    lost_modal.wait_for(state="hidden", timeout=5000)
    assert page.locator('[data-testid="kanban-column-Negotiation"] [data-testid="kanban-card-OPP-007"]').count() == 1

    page.locator('[data-testid="kanban-card-OPP-007"]').drag_to(page.locator('[data-testid="kanban-column-Closed Lost"]'))
    lost_modal.wait_for(state="visible", timeout=5000)
    page.locator('[data-testid="closed-lost-modal-input"]').fill("Budget frozen for Q4")
    page.locator('[data-testid="closed-lost-modal-confirm"]').click()
    lost_modal.wait_for(state="hidden", timeout=5000)
    assert page.locator('[data-testid="kanban-column-Closed Lost"] [data-testid="kanban-card-OPP-007"]').count() == 1
    page.locator('[data-testid="kanban-card-OPP-007"]').click()
    opp7_history = page.locator('[data-testid="stage-history-list"]').inner_text()
    assert "Negotiation → Closed Lost" in opp7_history and "Budget frozen for Q4" in opp7_history

    # Closed opportunity is final
    page.locator('[data-testid="requested-stage-select"]').select_option("Negotiation")
    page.locator('[data-testid="update-stage-button"]').click()
    err_banner.wait_for(state="visible", timeout=5000)
    assert "final" in err_banner.inner_text().lower()

    # 4d. Manager-only backward move (allowed for Manager, blocked for Sales Rep)
    page.locator('[data-testid="kanban-card-OPP-008"]').click()
    page.locator('[data-testid="requested-stage-select"]').select_option("Qualified")
    page.locator('[data-testid="update-stage-button"]').click()
    assert page.locator('[data-testid="kanban-column-Qualified"] [data-testid="kanban-card-OPP-008"]').count() == 1
    assert "Proposal → Qualified" in page.locator('[data-testid="stage-history-list"]').inner_text()

    # Switch to Sales Representative -> backward move on OPP-004 (Proposal -> Qualified) must be blocked
    page.locator('[data-testid="user-profile-button"]:visible').first.click()
    page.locator('[data-testid="role-switch-USR-001"]:visible').first.click()
    page.locator('[data-testid="desktop-sidebar"]:has-text("Sales Representative")').wait_for(state="visible", timeout=5000)
    page.locator('[data-testid="kanban-card-OPP-004"]').click()
    page.locator('[data-testid="requested-stage-select"]').select_option("Qualified")
    page.locator('[data-testid="update-stage-button"]').click()
    err_banner.wait_for(state="visible", timeout=5000)
    assert "Only a Sales Manager can move an opportunity back a stage" in err_banner.inner_text()
    assert page.locator('[data-testid="kanban-column-Proposal"] [data-testid="kanban-card-OPP-004"]').count() == 1

    # Switch back to Sales Manager for remaining E2E checks
    page.locator('[data-testid="user-profile-button"]:visible').first.click()
    page.locator('[data-testid="role-switch-USR-002"]:visible').first.click()
    page.locator('[data-testid="desktop-sidebar"]:has-text("Sales Manager")').wait_for(state="visible", timeout=5000)
    print("[interaction] Opportunities Kanban/List toggle, stage rules, lost-reason modal, and real history verified")

    # 5. Quotations warehouse check + tiered discount policy + non-standard legal flag
    page.goto(f"{BASE_URL}/quotations", wait_until="networkidle")
    discount_input = page.locator('input[type="number"][max="50"]').first
    tier_badge = page.locator('[data-testid="quotation-discount-tier"]')
    discount_input.fill("5")
    assert "Sales Rep Authorized" in tier_badge.inner_text(), "0-10% discount tier mismatch"
    discount_input.fill("12")
    assert "Sales Manager Approval Required" in tier_badge.inner_text(), "10.1-15% discount tier mismatch"
    discount_input.fill("18")
    assert "S&RO Director Approval Required" in tier_badge.inner_text(), "15.1%+ discount tier mismatch"

    page.locator('[data-testid="non-standard-legal-toggle"]').check()
    legal_alert = page.locator('[data-testid="legal-routing-alert"]')
    assert legal_alert.is_visible() and "Routed to Legal & Compliance" in legal_alert.inner_text(), (
        "Non-standard legal terms routing alert not shown"
    )

    # Pre-check default state displays as "Availability not checked" (US-13)
    precheck_badge = page.locator('[data-testid="stock-status-item-1"]')
    assert "Availability not checked" in precheck_badge.inner_text(), "Expected 'Availability not checked' pre-check status"

    page.locator('button:has-text("Retry Warehouse")').click()
    page.wait_for_selector("text=Warehouse Connected", timeout=5000)
    page.wait_for_timeout(500)
    assert "In Stock" in precheck_badge.inner_text(), "Line item should be In Stock after availability check"

    # Test shortage detection: change Alpine Shell quantity to 99 (stock is 45)
    qty_input = page.locator('table input[type="number"]').first
    qty_input.fill("99")
    page.wait_for_timeout(300)
    assert "Short" in precheck_badge.inner_text(), "Line item should show Short status when quantity exceeds stock"
    shortage_box = page.locator('[data-testid="shortage-warning"]')
    assert shortage_box.is_visible(), "Shortage warning banner must be visible"
    shortage_text = shortage_box.inner_text().lower()
    assert ("short by" in shortage_text or "shortfall" in shortage_text) and "nov 15, 2026" in shortage_text, (
        "Shortage warning must show shortfall units and expected arrival date"
    )

    # Adjust quantity back to 10 and re-check -> line returns to In Stock, warning disappears
    qty_input.fill("10")
    page.locator('button:has-text("Recheck")').click()
    page.wait_for_timeout(500)
    assert "In Stock" in precheck_badge.inner_text(), "Line item should return to In Stock after adjusting quantity"
    assert page.locator('[data-testid="shortage-warning"]').count() == 0, "Shortage warning should disappear after adjustment"

    # Send reservation request to Warehousing inbox
    req_res_btn = page.locator('[data-testid="request-reservation-btn"]')
    assert req_res_btn.is_visible(), "Request Reservation button missing"
    req_res_btn.click()
    page.wait_for_selector('[data-testid="quotation-reservation-pending"]', timeout=5000)
    assert "Pending" in page.locator('[data-testid="quotation-reservation-pending"]').inner_text(), (
        "Pending reservation card not shown on quotation"
    )
    print("[interaction] Quotations warehouse check, per-line shortage/arrival warnings, and reservation request creation verified")

    # Verify Warehousing workspace inbox and confirm reservation by switching to Warehousing user (USR-007)
    page.locator('[data-testid="user-profile-button"]:visible').first.click()
    page.locator('[data-testid="role-switch-USR-007"]:visible').first.click()
    page.wait_for_url("**/warehousing", timeout=10000)
    page.wait_for_timeout(200)

    inbox = page.locator('[data-testid="reservations-inbox"]')
    assert inbox.is_visible(), "Warehousing reservations inbox not visible"
    quo_res_row = inbox.locator('[data-testid^="reservation-row-"]:has-text("QUO-001")').first
    assert quo_res_row.is_visible(), "Reservation request for QUO-001 missing in Warehousing inbox"
    assert "Pending" in quo_res_row.inner_text(), "Reservation should be in Pending state"
    quo_res_row.locator('button:has-text("Confirm Reservation")').click()
    quo_res_row.locator("text=Confirmed").wait_for(state="visible", timeout=5000)
    print("[interaction] Warehousing inbox, pending reservation display, and Warehouse user confirmation verified")

    # Switch back to Sales Manager (USR-002) for sales orders and conversion
    page.locator('[data-testid="user-profile-button"]:visible').first.click()
    page.locator('[data-testid="role-switch-USR-002"]:visible').first.click()
    page.wait_for_url(f"{BASE_URL}/", timeout=10000)
    page.wait_for_timeout(200)

    # 6. Sales Orders prerequisites (including confirmed Warehouse reservation) + convert
    page.goto(f"{BASE_URL}/sales-orders", wait_until="networkidle")
    assert page.locator('[data-testid="checklist-stock-reserved"]:has-text("Verified — Denver WH items locked")').is_visible(), (
        "Stock Reserved checklist prerequisite should show confirmed status"
    )
    page.locator('[title="Click to record customer acceptance"]').click()
    page.locator('[title="Click to approve S&RO discount review"]').click()
    convert_btn = page.locator('button:has-text("Convert & Confirm")')
    assert not convert_btn.is_enabled(), (
        "Convert & Confirm should stay blocked while non-standard legal review is pending"
    )
    legal_block = page.locator('[data-testid="sales-order-legal-blocked"]')
    assert legal_block.is_visible(), "Legal & Compliance blocking prerequisite not visible"
    legal_block.click()
    assert convert_btn.is_enabled(), "Convert & Confirm remained disabled after recording Legal approval"
    convert_btn.click()
    assert page.locator('button:has-text("Order Confirmed")').is_visible(), "Order confirmation state not updated"

    # Record negative post-sales CSAT feedback on SO-002 and verify Dashboard CSAT updates after reload
    page.locator('[data-testid="csat-order-select"]').select_option("SO-002")
    page.locator('[data-testid="csat-rating-negative"]').click()
    page.locator('[data-testid="csat-comment-input"]').fill("Delayed mountain freight arrival")
    page.locator('[data-testid="csat-submit-button"]').click()
    page.goto(f"{BASE_URL}/", wait_until="networkidle")
    page.reload(wait_until="networkidle")
    updated_csat = page.locator('[data-testid="kpi-card-csat-value"]').inner_text().strip()
    assert updated_csat == "81.8%", f"Expected CSAT to update to 81.8% (9/11) after reload, got {updated_csat}"
    print("[interaction] Sales Orders prerequisites, legal review blocking, confirmation & CSAT feedback persistence verified")

    # 6b. Multi-quotation creation from Opportunity, status filters, & immutable revision snapshots
    page.goto(f"{BASE_URL}/opportunities", wait_until="networkidle")
    page.locator('text=OPP-003').first.click()
    create_quote_btn = page.locator('[data-testid="opportunity-create-quotation-btn"]')
    assert create_quote_btn.is_visible(), "Create Quotation button missing for OPP-003"
    create_quote_btn.click()
    page.wait_for_url("**/quotations?quotationId=QUO-*", timeout=10000)
    created_quote_id = page.locator('[data-testid="quotation-id-input"]').input_value()
    assert created_quote_id == "QUO-013", f"Expected auto-numbered QUO-013, got {created_quote_id}"
    assert page.locator('[data-testid="quotation-opportunity-input"]').input_value() == "OPP-003", (
        "Created quotation not linked to OPP-003"
    )

    # Enforces 1 active quotation per opportunity: returning to OPP-003 shows Open Quotation
    page.goto(f"{BASE_URL}/opportunities", wait_until="networkidle")
    page.locator('text=OPP-003').first.click()
    open_quote_btn = page.locator('[data-testid="opportunity-open-quotation-btn"]')
    assert open_quote_btn.is_visible(), "Open Quotation button should replace Create Quotation for OPP-003"
    open_quote_btn.click()
    page.wait_for_url("**/quotations?quotationId=QUO-013", timeout=10000)

    # Filterable Quotations List across statuses (including derived Expired)
    page.locator('[data-testid="quotations-filter-pending-approval"]').click()
    assert page.locator('[data-testid="quotation-row-QUO-002"]').is_visible(), "Pending Approval filter missing QUO-002"
    assert page.locator('[data-testid="quotation-row-QUO-003"]').count() == 0, "Pending Approval filter leaked QUO-003"

    page.locator('[data-testid="quotations-filter-sent"]').click()
    assert page.locator('[data-testid="quotation-row-QUO-003"]').is_visible(), "Sent filter missing QUO-003"

    page.locator('[data-testid="quotations-filter-accepted"]').click()
    assert page.locator('[data-testid="quotation-row-QUO-004"]').is_visible(), "Accepted filter missing QUO-004"

    page.locator('[data-testid="quotations-filter-expired"]').click()
    assert page.locator('[data-testid="quotation-row-QUO-005"]').is_visible(), "Expired filter missing QUO-005"

    page.locator('[data-testid="quotations-filter-all"]').click()
    page.locator('[data-testid="quotation-row-QUO-013"]').click()

    # Record negotiation revision -> increments revisionNumber and saves immutable snapshot
    page.goto(f"{BASE_URL}/negotiations?quotationId=QUO-013", wait_until="networkidle")
    assert "Active revision: 1" in page.locator('[data-testid="negotiation-subtitle"]').inner_text(), (
        "Expected initial active revision 1 for QUO-013"
    )
    page.locator('[data-testid="negotiation-revised-price"]').fill("$2,964")
    page.locator('[data-testid="negotiation-revised-terms"]').fill("5% discount · $2,964 total · Net 45")
    page.locator('[data-testid="negotiation-client-feedback"]').fill("Client approved 5% volume adjustment.")
    page.locator('[data-testid="negotiation-save-revision-btn"]').click()
    assert "Active revision: 2" in page.locator('[data-testid="negotiation-subtitle"]').inner_text(), (
        "Revision number did not increment to 2 after saving negotiation round"
    )

    # Inspect earlier Rev 1 read-only snapshot in Negotiations
    page.locator('[data-testid="revision-pill-1"]').click()
    snapshot_viewer = page.locator('[data-testid="revision-snapshot-viewer"]')
    assert snapshot_viewer.is_visible(), "Revision snapshot viewer did not open"
    assert "Read-Only Historical Snapshot" in snapshot_viewer.inner_text(), "Read-only badge missing in snapshot viewer"
    assert "$3,120.00" in snapshot_viewer.inner_text(), "Rev 1 original total $3,120.00 missing from snapshot"

    # Inspect earlier Rev 1 read-only in Quotations editor, then switch back to active Rev 2 and QUO-001
    page.goto(f"{BASE_URL}/quotations?quotationId=QUO-013", wait_until="networkidle")
    assert "$2,964.00" in page.locator('[data-testid="quotation-final-total"]').inner_text(), (
        "Active Rev 2 total $2,964.00 not reflected in Quotations editor"
    )
    page.locator('[data-testid="quotation-revision-selector"]').select_option("1")
    assert page.locator('[data-testid="readonly-revision-banner"]').is_visible(), (
        "Read-only banner missing when inspecting earlier Rev 1"
    )
    assert "$3,120.00" in page.locator('[data-testid="quotation-final-total"]').inner_text(), (
        "Rev 1 snapshot total $3,120.00 not restored when selecting Rev 1"
    )
    assert not page.locator('input[type="number"][max="50"]').first.is_enabled(), (
        "Discount input must be disabled on read-only earlier revision"
    )
    page.locator('[data-testid="return-active-revision-btn"]').click()
    assert page.locator('input[type="number"][max="50"]').first.is_enabled(), (
        "Discount input must be editable on active revision"
    )
    # Restore QUO-001 as active selection for downstream breadcrumb assertion
    page.locator('[data-testid="quotation-row-QUO-001"]').click()
    print("[interaction] Multi-quotation creation, status filters, negotiation revisions, & read-only snapshots verified")

    # 6c. Quotation tier pricing, editable unit prices, validity dates, & expiry enforcement (Issue #7)
    # Trade tier (QUO-001) defaults added product to tradePrice ($153.00 for SKU-003)
    page.locator('[data-testid="catalog-dropdown-toggle"]').click()
    page.locator('[data-testid="catalog-add-SKU-003"]').click()
    added_trade_price = page.locator('input[data-testid^="line-unit-price-"]').last
    assert added_trade_price.input_value() == "153.00", (
        f"Expected Trade tier default price 153.00 for SKU-003, got {added_trade_price.input_value()}"
    )

    # Inline invalid unit price rejection & valid edit recalculation
    for bad_val in ["", "0", "-5", "abc"]:
        added_trade_price.fill(bad_val)
        err_locator = page.locator('[data-testid^="line-unit-price-error-"]').last
        assert err_locator.is_visible(), f"Expected inline unit price error for '{bad_val}'"
    added_trade_price.fill("200")
    assert page.locator('[data-testid^="line-unit-price-error-"]').count() == 0, (
        "Unit price error did not clear on valid input"
    )
    # QUO-001 has 10*120 + 8*150 + 5*200 = 3400 gross, 18% discount (from step 5) or current discount
    updated_total_text = page.locator('[data-testid="quotation-final-total"]').inner_text()
    assert updated_total_text != "$2,040.00", "Final total did not recalculate after unit price edit"

    # Non-Trade tier (QUO-003 Wholesale) defaults added product to basePrice ($180.00 for SKU-003)
    page.locator('[data-testid="quotation-row-QUO-003"]').click()
    page.locator('[data-testid="catalog-dropdown-toggle"]').click()
    page.locator('[data-testid="catalog-add-SKU-003"]').click()
    added_base_price = page.locator('input[data-testid^="line-unit-price-"]').last
    assert added_base_price.input_value() == "180.00", (
        f"Expected non-Trade tier default basePrice 180.00 for SKU-003, got {added_base_price.input_value()}"
    )

    # Past validUntil inline validation error & Draft future-date restoration (on Draft QUO-013)
    page.locator('[data-testid="quotation-row-QUO-013"]').click()
    valid_until_input = page.locator('[data-testid="quotation-valid-until-input"]')
    valid_until_input.fill("2026-10-15")
    assert page.locator('[data-testid="quotation-valid-until-error"]').is_visible(), (
        "Expected inline error for past validUntil date"
    )
    assert page.locator('[data-testid="active-quotation-status-badge"]').inner_text() == "Expired", (
        "Draft quotation past validUntil should display Expired"
    )
    # Restore Draft by setting validUntil back into the future
    valid_until_input.fill("2026-12-28")
    assert page.locator('[data-testid="quotation-valid-until-error"]').count() == 0, (
        "validUntil error did not clear after restoring future date"
    )
    assert page.locator('[data-testid="active-quotation-status-badge"]').inner_text() == "Draft", (
        "Draft quotation did not restore cleanly after setting future validUntil"
    )
    page.locator('button:has-text("Save Draft")').click()

    # Expired quotation (QUO-005) blocks Accepted status & Sales Order conversion
    page.locator('[data-testid="quotation-row-QUO-005"]').click()
    assert page.locator('[data-testid="quotation-expired-banner"]').is_visible(), (
        "Expected expired banner on QUO-005"
    )
    accepted_opt = page.locator('[data-testid="quotation-status-select"] option[value="Accepted"]')
    assert accepted_opt.is_disabled(), "Accepted option must be disabled on expired quotation"
    assert not page.locator('[data-testid="quotation-send-btn"]').is_enabled(), (
        "Send Quotation must be disabled on expired quotation"
    )

    page.goto(f"{BASE_URL}/sales-orders", wait_until="networkidle")
    page.locator('select').first.select_option("QUO-005")
    assert page.locator('[data-testid="sales-order-expired-blocked"]').is_visible(), (
        "Expected expired quotation blocker in Sales Orders for QUO-005"
    )
    assert not page.locator('button:has-text("Convert & Confirm")').is_enabled(), (
        "Convert & Confirm must be disabled for expired QUO-005"
    )

    # Restore QUO-001 as active selection
    page.goto(f"{BASE_URL}/quotations?quotationId=QUO-001", wait_until="networkidle")
    print("[interaction] Quotation tier pricing, inline unit price validation, validity dates, & expiry enforcement verified")

    # 6d. Legal & Compliance review end-to-end workflow (FR-22 / Issue #4)
    # 1) Flag non-standard terms on QUO-002 with mandatory note as Sales Rep
    page.locator('[data-testid="user-profile-button"]:visible').first.click()
    page.locator('[data-testid="role-switch-USR-001"]:visible').first.click()
    page.wait_for_timeout(300)

    page.goto(f"{BASE_URL}/quotations?quotationId=QUO-002", wait_until="networkidle")
    quo2_toggle = page.locator('[data-testid="non-standard-legal-toggle"]')
    quo2_toggle.check()
    notes_input = page.locator('[data-testid="legal-notes-input"]')
    notes_input.fill("Custom 3-year warranty and unlimited liability rider requested by customer.")
    page.locator('[data-testid="legal-submit-terms-btn"]').click()
    page.wait_for_timeout(300)

    # Verify decision log has initial submission entry
    log_section = page.locator('[data-testid="legal-decision-log"]')
    assert log_section.is_visible(), "Legal decision log not visible on quotation"
    assert "Custom 3-year warranty" in log_section.inner_text(), "Initial terms note not recorded in decision log"
    assert "Pending" in page.locator('[data-testid="legal-status-badge"]').inner_text(), "Expected Pending status badge"

    # Verify Sales Orders shows Legal Review: Pending and blocks conversion for QUO-002
    page.goto(f"{BASE_URL}/sales-orders", wait_until="networkidle")
    page.locator('select').first.select_option("QUO-002")
    page.wait_for_timeout(200)
    quo2_legal_blocked = page.locator('[data-testid="sales-order-legal-blocked"]')
    assert quo2_legal_blocked.is_visible(), "Sales Order should show blocked Legal Review for QUO-002"
    assert "Pending" in quo2_legal_blocked.inner_text(), "Expected Pending in Sales Order legal status"
    assert not page.locator('button:has-text("Convert & Confirm")').is_enabled(), "Convert & Confirm should be disabled"

    # 2) Switch to Legal role (Hana Nabil, USR-006)
    page.locator('[data-testid="user-profile-button"]:visible').first.click()
    page.locator('[data-testid="role-switch-USR-006"]:visible').first.click()
    page.wait_for_timeout(300)
    page.goto(f"{BASE_URL}/legal", wait_until="networkidle")

    # In Legal inbox, verify QUO-002 review item is listed with terms note
    review_item = page.locator('[data-testid="legal-review-item-QUO-002"]')
    assert review_item.is_visible(), "QUO-002 not listed in Legal Review Inbox"
    terms_text = review_item.locator('[data-testid="legal-terms-note"]').inner_text()
    assert "Custom 3-year warranty" in terms_text, f"Terms note missing in legal inbox: {terms_text}"

    # Test mandatory comment validation on decision
    comment_input = review_item.locator('[data-testid="legal-comment-input"]')
    comment_input.fill("")
    review_item.locator('[data-testid="legal-redline-btn"]').click()
    assert review_item.locator('[data-testid="legal-comment-error"]').is_visible(), (
        "Mandatory comment validation error not shown when submitting empty comment"
    )

    # Legal redlines the contract terms
    comment_input.fill("Unlimited liability is rejected per RMO risk policy. Cap liability at 1x contract value.")
    review_item.locator('[data-testid="legal-redline-btn"]').click()
    page.wait_for_timeout(400)
    assert "Redlined" in review_item.locator('[data-testid="legal-review-status-QUO-002"]').inner_text(), (
        "Review status did not update to Redlined after Legal decision"
    )

    # 3) Switch back to Sales Representative (Omar Khaled, USR-001)
    page.locator('[data-testid="user-profile-button"]:visible').first.click()
    page.locator('[data-testid="role-switch-USR-001"]:visible').first.click()
    page.wait_for_timeout(300)

    # View QUO-002: verify Redlined state, Legal comments in decision log, and resubmit flow
    page.goto(f"{BASE_URL}/quotations?quotationId=QUO-002", wait_until="networkidle")
    assert "Redlined" in page.locator('[data-testid="legal-status-badge"]').inner_text(), "Quotation should show Redlined"
    assert "Cap liability at 1x contract value" in page.locator('[data-testid="legal-decision-log"]').inner_text(), (
        "Legal comment not displayed in decision log"
    )

    # Sales rep revises terms note and resubmits
    notes_input = page.locator('[data-testid="legal-notes-input"]')
    notes_input.fill("Liability capped at 1x contract value ($10,496) per Legal guidance; warranty revised to 2-year standard.")
    resubmit_btn = page.locator('[data-testid="legal-submit-terms-btn"]')
    assert "Resubmit" in resubmit_btn.inner_text(), "Button should offer Resubmit for Redlined quote"
    resubmit_btn.click()
    page.wait_for_timeout(300)
    assert "Pending" in page.locator('[data-testid="legal-status-badge"]').inner_text(), (
        "Status should return to Pending after resubmission"
    )

    # 4) Switch back to Legal role to approve revised terms
    page.locator('[data-testid="user-profile-button"]:visible').first.click()
    page.locator('[data-testid="role-switch-USR-006"]:visible').first.click()
    page.wait_for_timeout(300)
    page.goto(f"{BASE_URL}/legal", wait_until="networkidle")

    review_item = page.locator('[data-testid="legal-review-item-QUO-002"]')
    assert "Pending" in review_item.locator('[data-testid="legal-review-status-QUO-002"]').inner_text()
    comment_input = review_item.locator('[data-testid="legal-comment-input"]')
    comment_input.fill("Revised terms are compliant with corporate policy. Approved.")
    review_item.locator('[data-testid="legal-approve-btn"]').click()
    page.wait_for_timeout(400)
    assert "Approved" in review_item.locator('[data-testid="legal-review-status-QUO-002"]').inner_text(), (
        "Status did not transition to Approved after Legal approval"
    )

    # 5) Switch back to Sales Manager (Karim Mansour, USR-002) to verify unlock
    page.locator('[data-testid="user-profile-button"]:visible').first.click()
    page.locator('[data-testid="role-switch-USR-002"]:visible').first.click()
    page.wait_for_timeout(300)

    # Check Sales Orders for QUO-002: verify Legal Review shows Approved
    page.goto(f"{BASE_URL}/sales-orders", wait_until="networkidle")
    page.locator('select').first.select_option("QUO-002")
    page.wait_for_timeout(200)
    legal_status_box = page.locator('[data-testid="sales-order-legal-status"]')
    assert legal_status_box.is_visible() and "Approved" in legal_status_box.inner_text(), (
        "Sales Order should display Approved status for QUO-002"
    )

    # Check read-only audit log on Quotations has all events (Submitted, Redlined, Resubmitted, Approved)
    page.goto(f"{BASE_URL}/quotations?quotationId=QUO-002", wait_until="networkidle")
    quo2_log = page.locator('[data-testid="legal-decision-log"]').inner_text()
    quo2_log_lower = quo2_log.lower()
    assert "submitted" in quo2_log_lower and "redlined" in quo2_log_lower and "resubmitted" in quo2_log_lower and "approved" in quo2_log_lower, (
        f"Decision log missing complete lifecycle events: {quo2_log}"
    )

    # Restore QUO-001 as active selection for downstream assertions
    page.locator('[data-testid="quotation-row-QUO-001"]').click()
    print("[interaction] Legal & Compliance flagging, inbox, redline, resubmission, approval & audit log verified")

    # 7. Reports Warehouse CSV export
    page.goto(f"{BASE_URL}/reports", wait_until="networkidle")
    with tempfile.TemporaryDirectory() as tmpdir:
        with page.expect_download() as dl_info:
            page.locator('button:has-text("Export for Warehouse")').click()
        dl = dl_info.value
        dest = Path(tmpdir) / dl.suggested_filename
        dl.save_as(str(dest))
        assert "Warehouse" in dl.suggested_filename, f"Expected Warehouse filename, got {dl.suggested_filename}"
        assert dest.exists() and dest.stat().st_size > 100, "Warehouse export CSV missing or empty"
        print(f"[interaction] Warehouse CSV export verified ({dl.suggested_filename}, {dest.stat().st_size} bytes)")

    # 8. Price Lists filters & tier calculations
    page.goto(f"{BASE_URL}/price-lists", wait_until="networkidle")
    assert page.locator('label:text-is("Channel")').is_visible(), "Capitalized 'Channel' label missing"
    assert page.locator("text=20 of 20 products").is_visible(), "Expected all 20 products initially"
    assert page.locator("text=$120.00").first.is_visible(), "Expected Trade base price $120.00"

    # Switch Customer Tier -> Retail (+15%) and Wholesale (-25%)
    page.locator('button[aria-label="Customer Tier"]').click()
    page.locator('button:has-text("Retail")').click()
    assert page.locator("text=Approved Price List · Retail 2026").is_visible(), "Retail tier header not updated"
    assert page.locator("text=$138.00").first.is_visible(), "Retail 115% price ($138.00) not displayed"

    page.locator('button[aria-label="Customer Tier"]').click()
    page.locator('button:has-text("Wholesale")').click()
    assert page.locator("text=Approved Price List · Wholesale 2026").is_visible(), "Wholesale tier header not updated"
    assert page.locator("text=$90.00").first.is_visible(), "Wholesale 75% price ($90.00) not displayed"

    # Channel filter -> Direct Sales & E-Commerce subsets
    page.locator('button[aria-label="Channel"]').click()
    page.locator('button:has-text("Direct Sales")').click()
    assert page.locator("text=13 of 20 products").is_visible(), "Direct Sales channel filter count mismatch"
    assert page.locator("text=(3 of 4)").is_visible(), "Direct Sales promo rules count mismatch"

    page.locator('button[aria-label="Channel"]').click()
    page.locator('button:has-text("E-Commerce")').click()
    assert page.locator("text=15 of 20 products").is_visible(), "E-Commerce channel filter count mismatch"
    assert page.locator("text=(2 of 4)").is_visible(), "E-Commerce promo rules count mismatch"

    # Category + Search filter across both tables
    page.locator('button[aria-label="Category"]').click()
    page.locator('button:has-text("Footwear")').click()
    assert page.locator("text=3 of 20 products").is_visible(), "Footwear category count mismatch"
    assert page.locator("text=(1 of 4)").is_visible(), "Footwear + E-Commerce promo rules count mismatch"

    page.locator("#price-list-search").fill("Summit")
    assert page.locator("text=1 of 20 products").is_visible(), "Search 'Summit' product count mismatch"
    assert page.locator("text=Summit Launch Offer").is_visible(), "Search 'Summit' promo rule missing"

    # Empty state + Reset filters
    page.locator("#price-list-search").fill("NONEXISTENT-999")
    assert page.locator("text=No approved products match your current filters.").is_visible(), "Products empty state missing"
    assert page.locator("text=No promotional rules match your current filters.").is_visible(), "Promo rules empty state missing"

    page.locator('button:has-text("Reset filters")').first.click()
    assert page.locator("text=20 of 20 products").is_visible(), "Reset filters did not restore all products"
    assert page.locator("text=(4 of 4)").is_visible(), "Reset filters did not restore all promo rules"
    print("[interaction] Price Lists tier, channel, category, search, and reset filters verified")

    # 9. Budget state + footer removal + Favicon HTTP 200
    page.goto(f"{BASE_URL}/budget", wait_until="networkidle")
    assert page.locator("text=© 2026 RMO. All rights reserved.").count() == 0, "Legacy budget footer still present"
    assert page.locator("text=$350,000").first.is_visible(), "Approved FY2026 budget not displayed"
    for icon_path in ["/favicon.ico", "/icon.svg"]:
        with urllib.request.urlopen(f"{BASE_URL}{icon_path}", timeout=5) as icon_resp:
            assert icon_resp.status == 200, f"{icon_path} returned {icon_resp.status}"
    print("[interaction] Budget footer removed and /favicon.ico + /icon.svg HTTP 200 verified")

    # 10. Desktop Sidebar Collapse & Expand (256px <-> 76px)
    page.goto(f"{BASE_URL}/", wait_until="networkidle")
    sidebar = page.locator('[data-testid="desktop-sidebar"]:visible').first
    initial_width = sidebar.evaluate("el => Math.round(el.getBoundingClientRect().width)")
    assert initial_width == 256, f"Expected initial desktop sidebar width 256px, got {initial_width}"
    page.locator('button[aria-label="Collapse Navigation Sidebar"]:visible').first.click()
    page.wait_for_timeout(300)
    collapsed_width = sidebar.evaluate("el => Math.round(el.getBoundingClientRect().width)")
    assert collapsed_width == 76, f"Expected collapsed desktop sidebar width 76px, got {collapsed_width}"
    page.locator('button[aria-label="Expand Navigation Sidebar"]:visible').first.click()
    page.wait_for_timeout(300)
    expanded_width = sidebar.evaluate("el => Math.round(el.getBoundingClientRect().width)")
    assert expanded_width == 256, f"Expected re-expanded desktop sidebar width 256px, got {expanded_width}"
    print("[interaction] Desktop sidebar collapse & expand (256px <-> 76px) verified")

    # 11. Role-Targeted Notifications Mailbox, All/Pending/Read Tabs, Go To & Reload Persistence
    badge = page.locator('[data-testid="notifications-unread-badge"]:visible').first
    assert badge.is_visible(), "Notifications unread badge not visible for Sales Manager"
    initial_unread = int(badge.inner_text().strip())
    assert initial_unread == 3, f"Expected initial Sales Manager unread count 3, got {initial_unread}"

    # Switch to Legal & Compliance (USR-006) -> bell count and mailbox items change to Legal-only
    page.locator('[data-testid="user-profile-button"]:visible').first.click()
    page.locator('[data-testid="role-switch-USR-006"]:visible').first.click()
    page.wait_for_url("**/legal", timeout=10000)
    page.wait_for_timeout(200)
    legal_unread = int(badge.inner_text().strip())
    assert legal_unread == 1, f"Expected Legal & Compliance unread count 1, got {legal_unread}"
    page.locator('[data-testid="notifications-bell"]:visible').first.click()
    assert page.locator("text=Non-Standard Legal Terms Flagged: QUO-001").first.is_visible(), (
        "Legal role notification missing"
    )
    assert page.locator("text=High-Value Inbound Lead: Cascade Backcountry").count() == 0, (
        "Sales Manager notification leaked into Legal mailbox"
    )
    page.locator('[data-testid="notifications-bell"]:visible').first.click()

    # Switch back to Sales Manager (USR-002)
    page.locator('[data-testid="user-profile-button"]:visible').first.click()
    page.locator('[data-testid="role-switch-USR-002"]:visible').first.click()
    page.wait_for_url(f"{BASE_URL}/", timeout=10000)
    page.wait_for_timeout(200)
    assert int(badge.inner_text().strip()) == 3, "Sales Manager unread count did not restore to 3"

    page.locator('[data-testid="notifications-bell"]:visible').first.click()
    # Click the notification row in the dropdown to open the split-pane modal and mark it read
    page.locator("text=Discount Approval Requested: QUO-001").first.click()
    page.wait_for_timeout(400)
    notif_modal = page.locator('[data-testid="notifications-modal"]')
    notif_modal.wait_for(state="visible", timeout=8000)
    modal_list = page.locator('[data-testid="notifications-modal-list"]')
    modal_detail = page.locator('[data-testid="notifications-modal-detail"]')
    assert modal_list.is_visible(), "Modal left list pane missing"
    assert modal_detail.is_visible(), "Modal right detail pane missing"
    assert modal_detail.locator("text=QUO-001").count() > 0, "Item ID QUO-001 missing in modal detail"

    # Badge count must have decremented after opening notification
    updated_unread = int(badge.inner_text().strip())
    assert updated_unread == initial_unread - 1, f"Expected unread count {initial_unread - 1}, got {updated_unread}"

    # Verify Pending tab excludes newly read item and includes remaining pending item
    modal_list.locator('[data-testid="notifications-modal-filter-pending"]').click()
    assert modal_list.locator("text=Discount Approval Requested: QUO-001").count() == 0, (
        "Read notification still shown under Pending tab"
    )
    assert modal_list.locator("text=High-Value Inbound Lead: Cascade Backcountry").count() > 0, (
        "Unread notification missing under Pending tab"
    )

    # Verify Read tab shows newly read item + seeded Approved/Rejected resolved items
    modal_list.locator('[data-testid="notifications-modal-filter-read"]').click()
    modal_list.locator("text=Discount Approval Requested: QUO-001").first.wait_for(state="visible", timeout=5000)
    assert modal_list.locator("text=FY2026 Annual Budget Approved").count() > 0, (
        "Seeded Approved notification not visible under Read tab"
    )
    assert modal_list.locator("text=Discount Exception Denied: QUO-004").count() > 0, (
        "Seeded Rejected notification not visible under Read tab"
    )
    modal_list.locator("text=FY2026 Annual Budget Approved").first.click()
    assert modal_detail.locator('[data-testid="notification-resolved-outcome"]').inner_text().strip() == "Approved", (
        "Resolved outcome badge 'Approved' missing in detail pane"
    )

    # Switch to Pending, select Cascade Backcountry, and click Go to -> marks read & navigates to /leads
    modal_list.locator('[data-testid="notifications-modal-filter-pending"]').click()
    modal_list.locator("text=High-Value Inbound Lead: Cascade Backcountry").first.click()
    page.wait_for_timeout(200)
    assert int(badge.inner_text().strip()) == 1, "Expected unread count 1 after clicking second pending item"
    modal_detail.locator('[data-testid="notification-goto-button"]').click()
    page.wait_for_url("**/leads", timeout=10000)

    # Verify unread count persists across reload via localStorage
    page.reload(wait_until="networkidle")
    assert int(badge.inner_text().strip()) == 1, "Notification read state did not persist across reload"
    print("[interaction] Role-targeted notifications, All/Pending/Read tabs, resolved outcomes, Go to, and reload persistence verified")

    # 12. Clickable Breadcrumbs, Flow Stepper & Back Button Navigation
    page.goto(f"{BASE_URL}/", wait_until="networkidle")
    page.locator('[data-testid="page-flow-bar"]:visible a:has-text("Leads")').first.click()
    page.wait_for_url("**/leads", timeout=10000)
    page.locator('[data-testid="page-flow-bar"]:visible a:has-text("Quotations")').first.click()
    page.wait_for_url("**/quotations", timeout=10000)

    # Click Back button -> returns to /leads
    page.locator('[data-testid="page-back-button"]:visible').first.click()
    page.wait_for_url("**/leads", timeout=10000)

    # Clickable breadcrumb on /negotiations
    page.goto(f"{BASE_URL}/negotiations", wait_until="networkidle")
    page.locator('header nav[aria-label="Breadcrumb"]:visible a:has-text("OPP-001 Summit Adventures")').first.click()
    page.wait_for_url("**/opportunities", timeout=10000)
    print("[interaction] Clickable breadcrumbs, flow stepper, and Back button navigation verified")

    # 13. Finance Daily Summary Generation (Manager on /reports)
    page.goto(f"{BASE_URL}/reports", wait_until="networkidle")
    summary_strip = page.locator('[data-testid="daily-sales-summary-strip"]')
    assert summary_strip.is_visible(), "Daily Sales Summary strip missing on /reports"
    strip_text = summary_strip.inner_text()
    assert "November 05, 2026" not in strip_text and "$45,000" not in strip_text, (
        f"Static Daily Sales Summary constants still present: {strip_text}"
    )
    gen_btn = page.locator('[data-testid="generate-daily-summary-btn"]')
    assert gen_btn.is_visible(), "Generate now button must be visible for Sales Manager"
    today_iso = page.evaluate("() => new Date().toISOString().slice(0, 10)")
    gen_btn.click()
    page.wait_for_timeout(300)
    gen_btn.click()
    page.wait_for_timeout(300)
    assert f"Report Date: {today_iso}" in summary_strip.inner_text(), (
        f"Generated summary date {today_iso} not shown in Reports strip"
    )
    print("[interaction] Manager 'Generate now' on /reports updates live summary without duplication")

    # 14. Role Switcher, Hide-Not-Disable Guards & External Role Isolation
    page.goto(f"{BASE_URL}/", wait_until="networkidle")
    page.locator('[data-testid="user-profile-button"]:visible').first.click()
    page.locator('[data-testid="role-switch-USR-001"]:visible').first.click()
    page.wait_for_url("**/leads", timeout=10000)
    page.wait_for_timeout(200)

    desktop_nav = page.locator('[data-testid="desktop-sidebar"] nav')
    assert desktop_nav.locator('a[href="/"]').count() == 0, "Dashboard nav entry must be hidden for Sales Rep"
    assert page.locator('[data-testid="assign-lead-button"]').count() == 0, (
        "Lead Assign/Reassign button must be hidden for Sales Rep"
    )
    assert page.locator('[data-testid="page-flow-bar"] a[href="/"]').count() == 0, (
        "Dashboard quick link in PageFlowBar must be hidden for Sales Rep"
    )

    # Verify Rep vs non-owner lead status control visibility
    page.locator('tr:has-text("LEAD-002")').first.click()
    assert page.locator('[data-testid="lead-status-select"]').count() == 0, (
        "Lead status control must be hidden for Sales Rep on another rep's lead (LEAD-002)"
    )
    page.locator('tr:has-text("LEAD-007")').first.click()
    assert page.locator('[data-testid="lead-status-select"]').is_visible(), (
        "Lead status control must be visible for Sales Rep on their own assigned lead (LEAD-007)"
    )

    # Verify reload preserves Rep session & direct visit to / redirects to /leads with guard notice
    page.reload(wait_until="networkidle")
    assert "Sales Representative" in page.locator('[data-testid="desktop-sidebar"]').inner_text(), (
        "Active Rep role did not persist across reload"
    )
    page.goto(f"{BASE_URL}/", wait_until="networkidle")
    page.wait_for_url("**/leads", timeout=10000)

    # Verify Generate now button is hidden for Sales Rep on /reports
    page.goto(f"{BASE_URL}/reports", wait_until="networkidle")
    assert page.locator('[data-testid="generate-daily-summary-btn"]').count() == 0, (
        "Generate now button must be hidden for Sales Rep"
    )
    print("[interaction] Sales Rep role switch, reload persistence, Dashboard/Lead-Assign/Generate-now hiding, and / guard redirect verified")

    # Verify all 3 external roles have minimal nav and redirect away from sales URLs
    external_checks = [
        ("USR-006", "/legal", "Legal Review Inbox", "/leads"),
        ("USR-007", "/warehousing", "Warehousing Availability", "/quotations"),
        ("USR-008", "/finance", "Finance Overview & Budget", "/opportunities"),
    ]
    for role_id, home_route, nav_label, forbidden_route in external_checks:
        page.locator('[data-testid="user-profile-button"]:visible').first.click()
        page.locator(f'[data-testid="role-switch-{role_id}"]:visible').first.click()
        page.wait_for_url(f"**{home_route}", timeout=10000)
        page.wait_for_timeout(200)
        nav_links = page.locator('[data-testid="desktop-sidebar"] nav a')
        assert nav_links.count() == 1, f"External role {role_id} should have exactly 1 nav link, found {nav_links.count()}"
        assert nav_label in nav_links.first.inner_text(), f"Expected '{nav_label}' in nav for {role_id}"
        assert page.locator('[data-testid="desktop-sidebar"] nav a[href="/leads"]').count() == 0, (
            f"External role {role_id} leaked /leads nav link"
        )
        page.goto(f"{BASE_URL}{forbidden_route}", wait_until="networkidle")
        page.wait_for_url(f"**{home_route}", timeout=10000)
    print("[interaction] External roles (Legal, Warehousing, Finance) minimal nav & URL guard redirects verified")

    # 15. Finance Daily Summaries Inbox, Detail Page & CSV Export (as USR-008 on /finance)
    finance_inbox = page.locator('[data-testid="finance-daily-summaries"]')
    assert finance_inbox.is_visible(), "Finance daily summaries inbox missing on /finance"
    today_rows = page.locator(f'[data-testid="finance-summary-row-{today_iso}"]')
    assert today_rows.count() == 1, (
        f"Expected exactly 1 summary row for {today_iso} (no duplicates), found {today_rows.count()}"
    )
    page.locator(f'[data-testid="view-summary-{today_iso}"]').click()
    page.wait_for_url(f"**/finance/summaries/{today_iso}", timeout=10000)
    detail_el = page.locator('[data-testid="finance-summary-detail"]')
    detail_el.wait_for(state="visible", timeout=10000)
    detail_text = detail_el.inner_text()
    assert "Revenue Earned" in detail_text and "Cash Receipts" in detail_text and "Sales Tax" in detail_text, (
        "Summary detail page missing required breakdown fields"
    )
    with page.expect_download(timeout=10000) as fin_dl:
        page.locator('[data-testid="export-summary-csv-btn"]').click()
    fin_download = fin_dl.value
    assert fin_download.suggested_filename == f"Finance_Daily_Summary_{today_iso}.csv", (
        f"Unexpected summary CSV filename: {fin_download.suggested_filename}"
    )
    fin_csv_path = os.path.join(tempfile.gettempdir(), fin_download.suggested_filename)
    fin_download.save_as(fin_csv_path)
    with open(fin_csv_path, "r", encoding="utf-8") as f:
        fin_csv = f.read()
    assert "Summary ID" in fin_csv and today_iso in fin_csv, "Summary CSV missing expected headers/date"
    print("[interaction] Finance daily summaries inbox, dedicated detail page, and CSV export verified")

    # 16. Discount Tiers, Approvals, Budget Overrun Blocking & Deductions (Issue #3 / FR-18)
    # Switch to Sales Representative (USR-001 Alex Morgan)
    page.locator('[data-testid="user-profile-button"]:visible').first.click()
    page.locator('[data-testid="role-switch-USR-001"]:visible').first.click()
    page.wait_for_timeout(400)

    # Verify Rep cannot access /approvals (guard redirect to /leads per hide-not-disable)
    page.goto(f"{BASE_URL}/approvals", wait_until="networkidle")
    page.wait_for_url("**/leads", timeout=10000)

    # Go to active quotation QUO-001
    page.goto(f"{BASE_URL}/quotations?quotationId=QUO-001", wait_until="networkidle")
    discount_input = page.locator('[data-testid="quotation-discount-input"]')
    tier_badge = page.locator('[data-testid="quotation-discount-tier"]')
    send_btn = page.locator('[data-testid="quotation-send-btn"]')

    # 0-10% immediate application: Rep authorized, Send button enabled
    discount_input.fill("8")
    page.wait_for_timeout(100)
    assert "0–10% · Sales Rep Authorized" in tier_badge.inner_text(), "Expected 0-10% Rep Authorized badge"
    assert send_btn.is_enabled(), "Send Quotation should be enabled for 8% discount"

    # 10.1-15%: Sales Manager approval required
    discount_input.fill("14")
    page.wait_for_timeout(100)
    assert "10.1–15% · Sales Manager Approval Required" in tier_badge.inner_text(), "Expected 10.1-15% Manager badge"
    page.locator('button:has-text("Save Draft")').first.click()
    page.wait_for_timeout(300)
    assert send_btn.is_disabled(), "Send Quotation must be blocked while approval is pending"
    assert page.locator('[data-testid="approve-discount-btn"]').count() == 0, (
        "Approve button must be hidden for Sales Rep per hide-not-disable"
    )
    assert page.locator('[data-testid="reject-discount-btn"]').count() == 0, (
        "Reject button must be hidden for Sales Rep per hide-not-disable"
    )

    # 15.1%+: S&RO Director approval required
    discount_input.fill("18")
    page.wait_for_timeout(100)
    assert "15.1%+ · S&RO Director Approval Required" in tier_badge.inner_text(), "Expected 15.1%+ Director badge"

    # Overrun budget blocking
    page.locator('table input[type="number"]').first.fill("50000")
    discount_input.fill("40")
    page.wait_for_timeout(200)
    assert page.locator('[data-testid="quotation-budget-overrun"]').is_visible(), "Budget overrun warning missing"
    assert send_btn.is_disabled(), "Send Quotation must be blocked on budget overrun"

    # Restore manageable values and save 14% discount for Manager approval
    page.locator('table input[type="number"]').first.fill("10")
    discount_input.fill("14")
    page.locator('button:has-text("Save Draft")').first.click()
    page.wait_for_timeout(300)

    # Switch to Sales Manager (USR-002 Karim Mansour)
    page.locator('[data-testid="user-profile-button"]:visible').first.click()
    page.locator('[data-testid="role-switch-USR-002"]:visible').first.click()
    page.wait_for_timeout(400)

    # Manager can access /approvals and see seeded/pending requests
    page.goto(f"{BASE_URL}/approvals", wait_until="networkidle")
    assert page.locator("text=Discount Approvals & Budget Governance").is_visible(), "Approvals page missing"
    initial_budget_str = page.locator('[data-testid="approvals-remaining-budget"]').inner_text().strip()

    # Manager reviews QUO-001 directly on Quotations editor
    page.goto(f"{BASE_URL}/quotations?quotationId=QUO-001", wait_until="networkidle")
    assert page.locator('[data-testid="quotation-approval-decision-box"]').is_visible(), (
        "Decision box must be visible to Sales Manager"
    )
    page.locator('[data-testid="approval-comment-input"]').fill("Approved by Sales Manager for key account expansion.")
    page.locator('[data-testid="approve-discount-btn"]').click()
    page.wait_for_timeout(400)
    assert "Approved" in page.locator('[data-testid="quotation-approval-status"]').inner_text(), (
        "Quotation approval status not updated to Approved"
    )
    assert "Approved by Sales Manager" in page.locator('[data-testid="quotation-approver-comment"]').inner_text(), (
        "Approver comment not displayed on quotation"
    )

    # Check budget deduction in /approvals
    page.goto(f"{BASE_URL}/approvals", wait_until="networkidle")
    deducted_budget_str = page.locator('[data-testid="approvals-remaining-budget"]').inner_text().strip()
    assert initial_budget_str != deducted_budget_str, (
        f"Remaining budget was not deducted on approval: {initial_budget_str} vs {deducted_budget_str}"
    )

    # Switch back to Sales Rep (USR-001 Alex Morgan) -> sees Approved quotation and Send Quotation is unblocked
    page.locator('[data-testid="user-profile-button"]:visible').first.click()
    page.locator('[data-testid="role-switch-USR-001"]:visible').first.click()
    page.wait_for_timeout(400)

    page.goto(f"{BASE_URL}/quotations?quotationId=QUO-001", wait_until="networkidle")
    assert "Approved" in page.locator('[data-testid="quotation-approval-status"]').inner_text(), (
        "Sales Rep cannot see Approved status"
    )
    assert "Approved by Sales Manager" in page.locator('[data-testid="quotation-approver-comment"]').inner_text(), (
        "Sales Rep cannot see approver comment"
    )
    assert page.locator('[data-testid="approve-discount-btn"]').count() == 0, (
        "Approve button must remain hidden for Sales Rep"
    )
    assert page.locator('[data-testid="quotation-send-btn"]').is_enabled(), (
        "Send Quotation must be enabled after discount is Approved"
    )
    print("[interaction] Discount tiers (0-10%, 10.1-15%, 15.1%+), budget overrun blocking, Manager approval flow, budget deduction, & Rep unblocking verified")

    # 17. Sign out + strict unauthenticated redirect
    page.locator('button[aria-label="Sign out / switch user"]:visible').first.click()
    page.wait_for_url("**/login", timeout=10000)
    page.goto(f"{BASE_URL}/quotations", wait_until="networkidle")
    page.wait_for_url("**/login", timeout=10000)
    print("[interaction] Sign out and strict unauthenticated redirect verified")

    context.close()
    assert not console_errors, "Console errors during interactions:\n" + "\n".join(console_errors)
    assert not page_errors, "Page errors during interactions:\n" + "\n".join(page_errors)


def main() -> int:
    server_proc: subprocess.Popen | None = None
    try:
        if not is_server_reachable(BASE_URL):
            print(f"No server running at {BASE_URL}; starting standalone server...")
            server_proc = start_local_server()
        else:
            print(f"Using running server at {BASE_URL}")

        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            try:
                check_all_routes_and_viewports(browser)
                check_core_interactions(browser)
            finally:
                try:
                    browser.close()
                except Exception:
                    pass

        print("\nALL E2E AND RESPONSIVE CHECKS PASSED (0 errors, 0 overflows).")
        return 0
    finally:
        if server_proc is not None:
            server_proc.terminate()
            try:
                server_proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                server_proc.kill()


if __name__ == "__main__":
    sys.exit(main())
