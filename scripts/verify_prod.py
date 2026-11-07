import subprocess
import os

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
for path, w, h in [('login', 1100, 620), ('', 1400, 977)]:
    url = f"https://rmo.yehia.dev/{path}"
    fname = f"screenshots/prod_{path or 'dashboard'}.png"
    cmd = [
        CHROME,
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        "--hide-scrollbars",
        f"--window-size={w},{h}",
        f"--screenshot={os.path.abspath(fname)}",
        url
    ]
    subprocess.run(cmd, capture_output=True, timeout=20)
    print(f"Captured {fname} from {url}")

