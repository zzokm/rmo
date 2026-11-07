from PIL import Image
import numpy as np

img = Image.open('scripts/dash_nav.png').convert('RGB')
arr = np.array(img)
h, w, _ = arr.shape
print(f"Top nav size: {w}x{h}")

# Find breadcrumb x bounds
# breadcrumb is on left (dark text)
dark_left = (arr[:, :300, 0] < 50) & (arr[:, :300, 1] < 50) & (arr[:, :300, 2] < 50)
y_b, x_b = np.where(dark_left)
if len(x_b) > 0:
    print(f"Breadcrumb bounds: x=[{x_b.min()}, {x_b.max()}], y=[{y_b.min()}, {y_b.max()}]")

# Find search bar bounds on right
# Search input has border or background #f4f5f4
search_pixels = (np.abs(arr[:, 600:1100, 0] - 0xf4) < 5) & (np.abs(arr[:, 600:1100, 1] - 0xf5) < 5) & (np.abs(arr[:, 600:1100, 2] - 0xf4) < 5)
y_s, x_s = np.where(search_pixels)
if len(x_s) > 0:
    print(f"Search bar relative to workspace: x=[{600+x_s.min()}, {600+x_s.max()}], y=[{y_s.min()}, {y_s.max()}]")

