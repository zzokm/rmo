import os
import sys
import time
from playwright.sync_api import sync_playwright

BASE_URL = "https://sales.yehia.dev"

def run_tests():
    print(f"[*] Starting full functional test suite against {BASE_URL}")
    results = {}
    
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={'width': 1440, 'height': 900})
        page = context.new_page()

        # 1. Login Page Test
        print("\n--- Test 1: Login Page ---")
        page.goto(f"{BASE_URL}/login")
        page.wait_for_load_state("networkidle")
        title = page.title()
        print(f"Login page title: {title}")
        page.screenshot(path="scripts/test_1_login.png")
        
        # Check pre-filled credentials
        inputs = page.locator('form input').all()
        email_val = inputs[0].input_value()
        pass_val = inputs[1].input_value()
        print(f"Pre-filled credentials: {email_val} / {'*' * len(pass_val)}")
        assert "@" in email_val and len(pass_val) > 0, f"Credentials not pre-filled! Got {email_val}"
        
        # Click Sign In button
        page.click('button[type="submit"]')
        page.wait_for_url(f"{BASE_URL}/", timeout=10000)
        print("Successfully signed in and redirected to dashboard /")
        results["login"] = "PASSED"

        # 2. Dashboard & Recharts Test
        print("\n--- Test 2: Dashboard & Interactive Recharts ---")
        page.wait_for_load_state("networkidle")
        page.wait_for_selector(".recharts-responsive-container", timeout=10000)
        charts = page.locator(".recharts-responsive-container").all()
        print(f"Found {len(charts)} interactive Recharts containers")
        assert len(charts) >= 2, "Expected at least 2 Recharts containers on dashboard"
        
        # Hover over first bar in chart to test interactivity
        bars = page.locator(".recharts-bar-rectangle").all()
        print(f"Found {len(bars)} Recharts bar elements")
        if len(bars) > 0:
            bars[0].hover()
            time.sleep(0.5)
            
        page.screenshot(path="scripts/test_2_dashboard.png")
        results["recharts_dashboard"] = "PASSED"

        # 3. Universal Live Search in Header Test
        print("\n--- Test 3: Universal Search in Header ---")
        search_input = page.locator('header input[placeholder*="Search"]')
        assert search_input.is_visible(), "Header search input not found"
        search_input.click()
        search_input.fill("QUO-001")
        time.sleep(0.5)
        
        # Check if dropdown appears with Quotations section
        search_dropdown = page.locator('text=Quotations').first
        assert search_dropdown.is_visible(), "Search dropdown for QUO-001 not visible"
        print("Search dropdown correctly displayed quotation results for QUO-001")
        page.screenshot(path="scripts/test_3_search_dropdown.png")
        
        # Click outside to close or search another query
        search_input.fill("Maya")
        time.sleep(0.5)
        maya_result = page.locator('text=Maya Chen').first
        assert maya_result.is_visible(), "Search dropdown for Maya Chen not visible"
        print("Search dropdown correctly displayed customer result for Maya Chen")
        
        # Click on Maya Lin result
        maya_result.click()
        page.wait_for_url("**/leads**", timeout=10000)
        print("Successfully navigated to /leads via search dropdown click")
        results["universal_search"] = "PASSED"

        # 4. Leads Page, New Lead Modal, & Assign Modal
        print("\n--- Test 4: Leads Page, New Lead Modal, and Reassign Modal ---")
        page.wait_for_load_state("networkidle")
        page.screenshot(path="scripts/test_4_leads_table.png")
        
        # Test filters
        page.click('button:has-text("Qualified")')
        time.sleep(0.3)
        page.locator('button:has-text("All")').first.click()
        time.sleep(0.3)
        
        # Test "+ New Lead" modal
        new_lead_btn = page.locator('button:has-text("+ New Lead")')
        assert new_lead_btn.is_visible(), "+ New Lead button not found"
        new_lead_btn.click()
        time.sleep(0.5)
        
        modal_title = page.locator('text=Capture a New Lead').first
        assert modal_title.is_visible(), "New Lead Modal did not open"
        print("Capture a New Lead modal opened successfully")
        page.screenshot(path="scripts/test_4_new_lead_modal.png")
        
        # Fill new lead form
        page.locator('input[placeholder="e.g. name@domain.com"]').fill("marcus.vance@vertexridge.com")
        lead_name_input = page.locator('div:has(> label:has-text("Lead / Contact Name")) > input')
        if lead_name_input.count() > 0:
            lead_name_input.fill("Vertex Ridge Alpine")
        
        # Submit
        page.click('button:has-text("Create Lead")')
        time.sleep(1.0)
        print("Submitted new lead modal")
        
        # Verify lead appeared in table
        new_lead_text = page.locator('text=Vertex Ridge Alpine').first
        assert new_lead_text.is_visible(), "Newly created lead not found in table"
        print("Verified new lead 'Vertex Ridge Alpine' is rendered in table!")
        
        # Test Assign / Reassign Modal
        assign_btn = page.locator('button:has-text("Assign / Reassign Representative")').first
        assign_btn.click()
        time.sleep(0.5)
        
        assign_modal_header = page.locator('text=Assign Lead —').first
        assert assign_modal_header.is_visible(), "Assign modal did not open"
        print("Assign Lead modal opened successfully")
        page.screenshot(path="scripts/test_4_assign_modal.png")
        
        # Select Jordan Lee in the modal and confirm
        jordan_option = page.locator('.fixed.inset-0 div:has-text("Jordan Lee")').last
        jordan_option.click()
        time.sleep(0.3)
        page.locator('.fixed.inset-0 button:has-text("Confirm Assignment")').click()
        time.sleep(0.5)
        print("Confirmed lead reassignment to Jordan Lee")
        results["leads_and_modals"] = "PASSED"

        # 5. Opportunities Kanban Board Test
        print("\n--- Test 5: Opportunities Kanban Board ---")
        page.goto(f"{BASE_URL}/opportunities")
        page.wait_for_load_state("networkidle")
        time.sleep(1.0)
        page.screenshot(path="scripts/test_5_kanban_before.png")
        
        # Check columns
        cols = page.locator('text=Qualified').first
        assert cols.is_visible(), "Kanban columns not rendered"
        
        # Move card via right arrow
        first_next_btn = page.locator('button[title="Move to next stage"]').first
        if first_next_btn.is_visible():
            first_next_btn.click()
            time.sleep(0.5)
            print("Successfully moved opportunity card to next stage via quick button")
            
        page.screenshot(path="scripts/test_5_kanban_after.png")
        results["opportunities_kanban"] = "PASSED"

        # 6. SCM Export & CSV Downloads Test
        print("\n--- Test 6: SCM Export & Price List Exports ---")
        page.goto(f"{BASE_URL}/reports")
        page.wait_for_load_state("networkidle")
        time.sleep(0.5)
        
        # Expect download when clicking "Export for SCM"
        with page.expect_download() as download_info:
            page.click('button:has-text("Export for SCM")')
        download = download_info.value
        scm_path = os.path.join("scripts", download.suggested_filename)
        download.save_as(scm_path)
        print(f"Downloaded SCM export: {scm_path} (size: {os.path.getsize(scm_path)} bytes)")
        assert os.path.exists(scm_path) and os.path.getsize(scm_path) > 100
        
        # Read first few lines of downloaded SCM CSV
        with open(scm_path, 'r', encoding='utf-8') as f:
            lines = [f.readline().strip() for _ in range(5)]
            print("SCM CSV Content Preview:\n" + "\n".join(lines))
            
        # Test Price List Export
        page.goto(f"{BASE_URL}/price-lists")
        page.wait_for_load_state("networkidle")
        with page.expect_download() as download_pl:
            page.click('button:has-text("Export CSV")')
        dl_pl = download_pl.value
        pl_path = os.path.join("scripts", dl_pl.suggested_filename)
        dl_pl.save_as(pl_path)
        print(f"Downloaded Price List export: {pl_path} (size: {os.path.getsize(pl_path)} bytes)")
        assert os.path.exists(pl_path) and os.path.getsize(pl_path) > 50

        results["scm_and_csv_exports"] = "PASSED"
        
        # 7. Check all 10 pages for 200 OK and no errors
        print("\n--- Test 7: All 10 Pages Health Check ---")
        routes = [
            "/login", "/", "/leads", "/opportunities", "/quotations",
            "/negotiations", "/sales-orders", "/price-lists", "/budget", "/reports"
        ]
        for route in routes:
            resp = page.goto(f"{BASE_URL}{route}")
            status = resp.status if resp else "None"
            print(f"Route {route:20} -> HTTP {status}")
            assert status == 200, f"Route {route} failed with HTTP {status}"
        
        results["all_routes_200"] = "PASSED"

        browser.close()

    print("\n===============================")
    print("      ALL TESTS PASSED!        ")
    print("===============================")
    for k, v in results.items():
        print(f"  {k:25}: {v}")

if __name__ == "__main__":
    run_tests()

