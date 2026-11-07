from PIL import Image
import numpy as np

ref = np.array(Image.open('ref_screens/Sales Performance Dashboard.png').convert('RGB'), dtype=np.float32)
ren = np.array(Image.open('screenshots/Dashboard.png').convert('RGB'), dtype=np.float32)

diff = np.abs(ref - ren)
mismatch = np.any(diff > 20, axis=2)

# Check by vertical section in workspace (x >= 256):
sections = [
    ("Top Nav (0-64)", 0, 64),
    ("Title & Filters (64-180)", 64, 180),
    ("KPI Cards (180-340)", 180, 340),
    ("Middle Charts (340-620)", 340, 620),
    ("Bottom Tables (620-977)", 620, 977),
]

for name, y1, y2 in sections:
    sub_mis = mismatch[y1:y2, 256:]
    pct = (sub_mis.sum() / sub_mis.size) * 100
    print(f"{name:30s}: mismatch={pct:5.2f}% ({sub_mis.sum()} px)")

