from PIL import Image
import numpy as np

img = Image.open('ref_screens/sidebar_ref.png').convert('RGB')
arr = np.array(img)
pill_pixels = (np.abs(arr[:, :, 0] - 0x1c) < 5) & (np.abs(arr[:, :, 1] - 0x3e) < 5) & (np.abs(arr[:, :, 2] - 0x23) < 5)
cols = np.where(pill_pixels.any(axis=0))[0]
rows = np.where(pill_pixels.any(axis=1))[0]
print(f"Pill bounds: x=[{cols[0]}, {cols[-1]}] (w={cols[-1]-cols[0]+1}), y=[{rows[0]}, {rows[-1]}] (h={rows[-1]-rows[0]+1})")

