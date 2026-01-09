
from playwright.sync_api import sync_playwright, expect

def run(playwright):
    browser = playwright.chromium.launch(headless=True)
    page = browser.new_page()

    # 1. Load the page
    print("Loading page...")
    page.goto("http://localhost:8080/index.html")
    page.wait_for_load_state("networkidle")

    # 2. Verify Title and Header
    print("Verifying header...")
    expect(page.locator("header .brand")).to_contain_text("G.I.N.A 2026")
    page.screenshot(path="verification/01_header_intro.png")

    # 3. Scroll to Yemen Section and check Mascot
    print("Scrolling to Yemen...")
    # Scroll to the element
    yemen_card = page.locator("#card-yemen-split")
    yemen_card.scroll_into_view_if_needed()

    # Wait for Mascot Bubble to update (logic has a small delay/animation)
    page.wait_for_timeout(2000)

    # Check Bubble Text
    bubble = page.locator(".speech-bubble")
    print(f"Bubble text: {bubble.inner_text()}")
    expect(bubble).to_contain_text("Besties? Lol.")

    page.screenshot(path="verification/02_yemen_mascot.png")

    # 4. Scroll to Hadramawt (Map/SVG Visualization)
    print("Scrolling to Hadramawt...")
    hadramawt_card = page.locator("#card-yemen-hadramawt")
    hadramawt_card.scroll_into_view_if_needed()
    page.wait_for_timeout(1000)

    # Verify Map element exists
    expect(page.locator("#card-yemen-hadramawt .map-frame svg")).to_be_visible()

    page.screenshot(path="verification/03_hadramawt_map.png")

    browser.close()

with sync_playwright() as playwright:
    run(playwright)
