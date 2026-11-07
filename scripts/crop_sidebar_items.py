from PIL import Image
import numpy as np

img = Image.open('ref_screens/sidebar_ref.png').convert('RGB')
arr = np.array(img)

# Crop each item to examine
items = [
    ("Dashboard", 100, 140),
    ("Leads", 145, 185),
    ("Opportunities", 188, 228),
    ("Quotations", 232, 272),
    ("Negotiations", 276, 316),
    ("Budget", 320, 360),
    ("Sales Orders", 364, 404),
    ("Price Lists", 408, 448),
    ("Reports", 452, 492),
    ("Bottom User", 930, 970),
]

for name, y1, y2 in items:
    crop = img.crop((0, y1, 256, y2))
    crop.save(f"scripts/sidebar_{name.replace(' ', '_').lower()}.png")
print("Saved sidebar item crops.")

