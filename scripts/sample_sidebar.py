from PIL import Image
import numpy as np

img = Image.open('ref_screens/sidebar_ref.png').convert('RGB')
arr = np.array(img)
# Sample several y positions at x=128 (center of sidebar)
for y in range(0, 977, 40):
    c = arr[y, 128]
    print(f"y={y:3d}: #{c[0]:02x}{c[1]:02x}{c[2]:02x}")

