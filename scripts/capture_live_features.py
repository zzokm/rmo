import os
import time
import subprocess
from pathlib import Path

CHROME_PATH = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
OUT_DIR = Path("screenshots_live")
OUT_DIR.mkdir(exist_ok=True)

routes = [
    ("login", "https://rmo.yehia.dev/login", 1440, 900),
    ("dashboard", "https://rmo.yehia.dev/", 1440, 900),
    ("leads", "https://rmo.yehia.dev/leads", 1440, 900),
    ("opportunities", "https://rmo.yehia.dev/opportunities", 1440, 900),
    ("quotations", "https://rmo.yehia.dev/quotations", 1440, 900),
    ("sales_orders", "https://rmo.yehia.dev/sales-orders", 1440, 900),
    ("budget", "https://rmo.yehia.dev/budget", 1440, 900),
]

for name, url, w, h in routes:
    out_path = OUT_DIR / f"{name}.png"
    cmd = [
        CHROME_PATH,
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        f"--window-size={w},{h}",
        f"--screenshot={out_path.resolve()}",
        url
    ]
    subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print(f"Captured {name} to {out_path}")

