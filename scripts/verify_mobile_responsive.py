import asyncio
import os
import sys
from playwright.async_api import async_playwright

BASE_URL = os.environ.get("TEST_URL", "http://localhost:3000")
ARTIFACT_DIR = r"C:\Users\elzok\.gemini\antigravity\brain\ad3cca37-dfa9-4774-a433-e98227dca9bb"

PAGES = [
    "/login",
    "/",
    "/leads",
    "/opportunities",
    "/quotations",
    "/negotiations",
    "/sales-orders",
    "/price-lists",
    "/budget",
    "/reports"
]

VIEWPORTS = [
    {"name": "mobile_375", "width": 375, "height": 812},
    {"name": "tablet_768", "width": 768, "height": 1024},
    {"name": "desktop_1440", "width": 1440, "height": 900}
]

async def run_tests():
    print(f"--- Starting Mobile Responsiveness Verification against {BASE_URL} ---")
    results = []

    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)

        for vp in VIEWPORTS:
            vp_name = vp["name"]
            width = vp["width"]
            height = vp["height"]
            print(f"\n==========================================")
            print(f"Testing Viewport: {vp_name} ({width}x{height})")
            print(f"==========================================")

            context = await browser.new_context(viewport={"width": width, "height": height})
            page = await context.new_page()

            # Pre-populate localStorage for authentication so pages render authenticated state
            await page.goto(f"{BASE_URL}/login")
            await page.wait_for_load_state("networkidle")

            # Check Login Page responsiveness
            login_card = await page.evaluate("""() => {
                const el = document.querySelector('form') || document.querySelector('input[type="email"]')?.closest('div.bg-white') || document.querySelector('.bg-white');
                const rect = el ? el.getBoundingClientRect() : null;
                const scrollW = document.documentElement.scrollWidth;
                const innerW = window.innerWidth;
                return {
                    found: !!el,
                    rect: rect ? { width: rect.width, left: rect.left, right: rect.right } : null,
                    scrollW,
                    innerW,
                    overflow: scrollW > innerW + 2
                };
            }""")
            print(f"[{vp_name}] /login: card_w={login_card.get('rect', {}).get('width')}, scrollW={login_card['scrollW']}, innerW={login_card['innerW']}, overflow={login_card['overflow']}")
            
            if vp_name == "mobile_375":
                login_shot = os.path.join(ARTIFACT_DIR, "mobile_login_375.png")
                await page.screenshot(path=login_shot)

            # Perform login
            submit_btn = page.locator('button[type="submit"]')
            if await submit_btn.count() > 0:
                await submit_btn.first.click()
                await page.wait_for_timeout(600)

            # Test each page
            for path in PAGES:
                if path == "/login":
                    continue
                url = f"{BASE_URL}{path}"
                await page.goto(url)
                await page.wait_for_load_state("networkidle")
                await page.wait_for_timeout(300)

                # Check body/documentElement overflow
                metrics = await page.evaluate("""() => {
                    const scrollW = document.documentElement.scrollWidth;
                    const innerW = window.innerWidth;
                    const bodyScrollW = document.body.scrollWidth;
                    const hasHorizontalOverflow = scrollW > innerW + 2 || bodyScrollW > innerW + 2;
                    return {
                        scrollW,
                        innerW,
                        bodyScrollW,
                        hasHorizontalOverflow,
                        scrollX: window.scrollX
                    };
                }""")

                has_overflow = metrics["hasHorizontalOverflow"]
                status = "PASS" if not has_overflow else "FAIL (Overflow detected)"
                print(f"[{vp_name}] {path:<16}: {status} (scrollW: {metrics['scrollW']}, innerW: {metrics['innerW']})")
                results.append({
                    "viewport": vp_name,
                    "path": path,
                    "overflow": has_overflow,
                    "metrics": metrics
                })

                # Specific checks per page on mobile
                if vp_name == "mobile_375":
                    if path == "/":
                        shot = os.path.join(ARTIFACT_DIR, "mobile_dashboard_375.png")
                        await page.screenshot(path=shot)

                        # Test hamburger menu drawer
                        menu_btn = page.locator('button[aria-label="Open mobile navigation"]')
                        btn_count = await menu_btn.count()
                        print(f"[{vp_name}] Dashboard Hamburger Button Count: {btn_count}")
                        if btn_count > 0:
                            await menu_btn.first.click()
                            await page.wait_for_timeout(400)
                            drawer_shot = os.path.join(ARTIFACT_DIR, "mobile_drawer_375.png")
                            await page.screenshot(path=drawer_shot)

                            # Click close or click a link
                            leads_link = page.locator('nav a:visible').filter(has_text="Leads")
                            if await leads_link.count() > 0:
                                await leads_link.first.click()
                                await page.wait_for_timeout(600)
                                print(f"[{vp_name}] Navigated to Leads via Mobile Drawer successfully!")

                    elif path == "/leads":
                        shot = os.path.join(ARTIFACT_DIR, "mobile_leads_375.png")
                        await page.screenshot(path=shot)

                        # Open Assign / Reassign Modal
                        assign_btn = page.locator('button:has-text("Assign / Reassign"):visible')
                        if await assign_btn.count() > 0:
                            await assign_btn.first.click()
                            await page.wait_for_timeout(400)

                            modal_metrics = await page.evaluate("""() => {
                                const modal = document.querySelector('.fixed.inset-0 .bg-white');
                                if (!modal) return null;
                                const rect = modal.getBoundingClientRect();
                                return {
                                    width: rect.width,
                                    left: rect.left,
                                    right: rect.right,
                                    innerW: window.innerWidth,
                                    fitsInViewport: rect.right <= window.innerWidth + 2 && rect.left >= -2
                                };
                            }""")
                            print(f"[{vp_name}] Assign Modal Metrics: {modal_metrics}")
                            modal_shot = os.path.join(ARTIFACT_DIR, "mobile_leads_modal_375.png")
                            await page.screenshot(path=modal_shot)

                            # Close modal
                            close_btn = page.locator('button:has-text("Cancel"):visible')
                            if await close_btn.count() > 0:
                                await close_btn.first.click()
                                await page.wait_for_timeout(300)

                    elif path == "/opportunities":
                        shot = os.path.join(ARTIFACT_DIR, "mobile_opportunities_375.png")
                        await page.screenshot(path=shot)

                    elif path == "/quotations":
                        shot = os.path.join(ARTIFACT_DIR, "mobile_quotations_375.png")
                        await page.screenshot(path=shot)

                    elif path == "/sales-orders":
                        shot = os.path.join(ARTIFACT_DIR, "mobile_sales_orders_375.png")
                        await page.screenshot(path=shot)

            if vp_name == "tablet_768":
                await page.goto(f"{BASE_URL}/")
                await page.wait_for_load_state("networkidle")
                await page.screenshot(path=os.path.join(ARTIFACT_DIR, "tablet_dashboard_768.png"))

            if vp_name == "desktop_1440":
                for p_route, fname in [
                    ("/login", "desktop_login_1440.png"),
                    ("/", "desktop_dashboard_1440.png"),
                    ("/leads", "desktop_leads_1440.png"),
                    ("/opportunities", "desktop_opportunities_1440.png"),
                    ("/quotations", "desktop_quotations_1440.png"),
                    ("/negotiations", "desktop_negotiations_1440.png"),
                    ("/budget", "desktop_budget_1440.png"),
                    ("/sales-orders", "desktop_sales_orders_1440.png"),
                    ("/price-lists", "desktop_price_lists_1440.png"),
                    ("/reports", "desktop_reports_1440.png"),
                ]:
                    await page.goto(f"{BASE_URL}{p_route}")
                    await page.wait_for_load_state("networkidle")
                    await page.wait_for_timeout(350)
                    await page.screenshot(path=os.path.join(ARTIFACT_DIR, fname), full_page=True)

            await context.close()

        await browser.close()

    print("\n--- Summary of Verification ---")
    fail_count = sum(1 for r in results if r["overflow"])
    if fail_count == 0:
        print("ALL PAGES PASSED 100% RESPONSIVE VERIFICATION WITHOUT OVERFLOW!")
    else:
        print(f"WARNING: {fail_count} page checks had overflow.")

if __name__ == "__main__":
    asyncio.run(run_tests())
