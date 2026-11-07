from PIL import Image
import numpy as np

hdr = Image.open('scripts/login_header_crop.png').convert('RGB')
arr = np.array(hdr)
h, w, _ = arr.shape
print(f"Header crop size: {w}x{h}")
# Find non-background pixels (bg is #f4f5f4)
diff = np.abs(arr.astype(int) - np.array([0xf4, 0xf5, 0xf4])).sum(axis=2)
mask = diff > 20
if np.any(mask):
    y_idx, x_idx = np.where(mask)
    print(f"Content in header crop: x=[{x_idx.min()}, {x_idx.max()}] y=[{y_idx.min()}, {y_idx.max()}]")
    print(f"Absolute y in screen: [{40 + y_idx.min()}, {40 + y_idx.max()}]")
    print(f"Absolute x in screen: [{350 + x_idx.min()}, {350 + x_idx.max()}]")

