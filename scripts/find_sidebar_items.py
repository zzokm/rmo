from PIL import Image
import numpy as np

img = Image.open('ref_screens/sidebar_ref.png').convert('RGB')
arr = np.array(img)

# White or light pixels: R > 150 and G > 150 and B > 150
light_pixels = (arr[:, :, 0] > 150) & (arr[:, :, 1] > 150) & (arr[:, :, 2] > 150)

# Check which y rows have light pixels in x=[20, 240]
row_counts = light_pixels[:, 20:240].sum(axis=1)

# Group into continuous spans
spans = []
in_span = False
start = 0
for y, count in enumerate(row_counts):
    if count >= 3 and not in_span:
        in_span = True
        start = y
    elif count < 3 and in_span:
        in_span = False
        spans.append((start, y))

for idx, (y1, y2) in enumerate(spans):
    # find x range
    sub = light_pixels[y1:y2, 20:240]
    cols = np.where(sub.any(axis=0))[0]
    x1, x2 = cols[0] + 20, cols[-1] + 20
    print(f"Item {idx:2d}: y=[{y1:3d}, {y2:3d}] (h={y2-y1:2d}) x=[{x1:3d}, {x2:3d}]")

