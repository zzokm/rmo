from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto('http://localhost:3000/quotations')
    print('Initial URL:', page.url)
    row5 = page.locator("[data-testid='quotation-row-QUO-005']")
    print('row5 count:', row5.count(), 'visible:', row5.is_visible())
    row5.click()
    page.wait_for_timeout(1000)
    print('URL after click:', page.url)
    print('Active quotation ID input:', page.locator("[data-testid='quotation-id-input']").input_value())
    print('Banner count:', page.locator("[data-testid='quotation-expired-banner']").count())
    print('Status badge:', page.locator("[data-testid='active-quotation-status-badge']").inner_text())
    browser.close()
