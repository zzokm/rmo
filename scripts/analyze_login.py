import numpy as np
from PIL import Image

img = Image.open('ref_screens/Login.png').convert('RGB')
arr = np.array(img)
h, w, c = arr.shape

# Card stroke is #2a5d34 and fill is #e1e3de. Card size is 379x415.
# Let's search for card pixels
card_pixels = (np.abs(arr[:, :, 0] - 0xe1) < 5) & (np.abs(arr[:, :, 1] - 0xe3) < 5) & (np.abs(arr[:, :, 2] - 0xde) < 5)
rows = np.any(card_pixels, axis=1)
cols = np.any(card_pixels, axis=0)
if np.any(rows) and np.any(cols):
    rmin, rmax = np.where(rows)[0][[0, -1]]
    cmin, cmax = np.where(cols)[0][[0, -1]]
    print(f"Card bounds: left={cmin}, top={rmin}, right={cmax}, bottom={rmax}, width={cmax-cmin+1}, height={rmax-rmin+1}")

# Let's search for the login button fill #346147 or similar green
btn_pixels = (np.abs(arr[:, :, 0] - 0x34) < 10) & (np.abs(arr[:, :, 1] - 0x61) < 10) & (np.abs(arr[:, :, 2] - 0x47) < 10)
rows = np.any(btn_pixels, axis=1)
cols = np.any(btn_pixels, axis=0)
if np.any(rows) and np.any(cols):
    b_rmin, b_rmax = np.where(rows)[0][[0, -1]]
    b_cmin, b_cmax = np.where(cols)[0][[0, -1]]
    print(f"Button bounds: left={b_cmin}, top={b_rmin}, right={b_cmax}, bottom={b_rmax}, width={b_cmax-b_cmin+1}, height={b_rmax-b_rmin+1}")
