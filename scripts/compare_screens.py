import os
import sys
import subprocess
import numpy as np
from PIL import Image

PAGES = [
    {
        "name": "Login",
        "path": "/login",
        "ref": "ref_screens/Login.png",
        "size": (1100, 620),
    },
    {
        "name": "Dashboard",
        "path": "/",
        "ref": "ref_screens/Sales Performance Dashboard.png",
        "size": (1400, 977),
    },
    {
        "name": "Leads",
        "path": "/leads",
        "ref": "ref_screens/Leads.png",
        "size": (1400, 911),
    },
    {
        "name": "Opportunities",
        "path": "/opportunities",
        "ref": "ref_screens/Opportunities.png",
        "size": (1400, 804),
    },
    {
        "name": "Quotations",
        "path": "/quotations",
        "ref": "ref_screens/Quotation Management.png",
        "size": (1400, 766),
    },
    {
        "name": "Negotiations",
        "path": "/negotiations",
        "ref": "ref_screens/Negotiation Management.png",
        "size": (1400, 768),
    },
    {
        "name": "Sales Orders",
        "path": "/sales-orders",
        "ref": "ref_screens/Sales Orders.png",
        "size": (1400, 1002),
    },
    {
        "name": "Price Lists",
        "path": "/price-lists",
        "ref": "ref_screens/Price Lists.png",
        "size": (1400, 967),
    },
    {
        "name": "Annual Budget & Tracking",
        "path": "/budget",
        "ref": "ref_screens/Annual Budget & Tracking.png",
        "size": (1400, 899),
    },
    {
        "name": "Reports",
        "path": "/reports",
        "ref": "ref_screens/Reports.png",
        "size": (1400, 1480),
    },
]

CHROME_PATH = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
SCREENSHOT_DIR = "screenshots"
os.makedirs(SCREENSHOT_DIR, exist_ok=True)

def capture(url, out_path, size):
    w, h = size
    cmd = [
        CHROME_PATH,
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        "--hide-scrollbars",
        f"--window-size={w},{h}",
        f"--screenshot={os.path.abspath(out_path)}",
        url
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, timeout=20)
    return os.path.exists(out_path)

def compare(page_info):
    name = page_info["name"]
    ref_file = page_info["ref"]
    w, h = page_info["size"]
    out_file = os.path.join(SCREENSHOT_DIR, f"{name.replace(' ', '_')}.png")
    diff_file = os.path.join(SCREENSHOT_DIR, f"diff_{name.replace(' ', '_')}.png")
    
    url = f"http://localhost:3000{page_info['path']}"
    if not capture(url, out_file, (w, h)):
        print(f"[{name}] FAILED to capture screenshot.")
        return

    # Load images
    ref_img = Image.open(ref_file).convert("RGB")
    rendered_img = Image.open(out_file).convert("RGB")
    
    # Resize rendered if needed to match ref
    if rendered_img.size != ref_img.size:
        print(f"[{name}] Size mismatch! Ref: {ref_img.size}, Rendered: {rendered_img.size}")
        rendered_img = rendered_img.resize(ref_img.size)

    ref_arr = np.array(ref_img, dtype=np.float32)
    ren_arr = np.array(rendered_img, dtype=np.float32)

    diff = np.abs(ref_arr - ren_arr)
    diff_norm = np.clip(diff * 3, 0, 255).astype(np.uint8) # amplified diff for visualization
    Image.fromarray(diff_norm).save(diff_file)

    # Calculate match percentage (tolerance of 15 / 255)
    close_pixels = np.all(diff < 20, axis=2)
    match_pct = (np.sum(close_pixels) / close_pixels.size) * 100
    mae = np.mean(diff)

    print(f"[{name}] Match: {match_pct:.2f}% | MAE: {mae:.2f} | Ref: {ref_img.size} | Rendered: {rendered_img.size}")

if __name__ == "__main__":
    filter_arg = sys.argv[1].lower() if len(sys.argv) > 1 else None
    for p in PAGES:
        if filter_arg is None or filter_arg in p["name"].lower() or filter_arg in p["path"].lower():
            compare(p)

