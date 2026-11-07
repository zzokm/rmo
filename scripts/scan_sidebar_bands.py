from PIL import Image
import numpy as np

img = Image.open('ref_screens/sidebar_ref.png').convert('RGB')
arr = np.array(img)
h, w, c = arr.shape

# Main sidebar bg color is arr[100, 100]
bg = arr[100, 100]
print(f"Sidebar bg: #{bg[0]:02x}{bg[1]:02x}{bg[2]:02x}")

# Find horizontal rows with content (text or icons)
diff = np.abs(arr.astype(int) - bg.astype(int)).sum(axis=2)
row_diff = diff[:, 20:236].mean(axis=1) # look inside content area

# find peaks / bands of text
in_band = False
bands = []
start = 0
for y, val in enumerate(row_diff):
    if val > 15 and not in_band:
        in_band = True
        start = y
    elif val <= 15 and in_band:
        in_band = False
        if y - start >= 5: # band height at least 5px
            bands.append((start, y))

for idx, (y1, y2) in enumerate(bands):
    crop = arr[y1:y2, 10:246]
    # find x bounds
    col_diff = diff[y1:y2, 10:246].mean(axis=0)
    nonzero = np.where(col_diff > 10)[0]
    if len(nonzero) > 0:
        x1, x2 = nonzero[0] + 10, nonzero[-1] + 10
        print(f"Band {idx:2d}: y=[{y1:3d}, {y2:3d}] (h={y2-y1:2d}) x=[{x1:3d}, {x2:3d}] (w={x2-x1:3d})")

