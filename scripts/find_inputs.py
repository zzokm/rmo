import numpy as np
from PIL import Image

img = Image.open('ref_screens/Login.png').convert('RGB')
arr = np.array(img)

# Input fields have fill #f3f4f1 and stroke #183e2c (size 290x47)
# Let's search for input field stroke or fill inside the card
# Let's find rows where stroke #183e2c appears
stroke_pixels = (np.abs(arr[:, :, 0] - 0x18) < 15) & (np.abs(arr[:, :, 1] - 0x3e) < 15) & (np.abs(arr[:, :, 2] - 0x2c) < 15)
# Let's inspect vertical slice in the middle of card (x = 550)
slice_550 = arr[:, 550]
for y in range(100, 600):
    p = slice_550[y]
    if y % 10 == 0:
        pass
    # check for significant color changes
# Let's find all connected components of the inputs or buttons
from scipy import ndimage
labeled, num_features = ndimage.label(stroke_pixels)
print(f"Num stroke components: {num_features}")
for i in range(1, num_features+1):
    pts = np.argwhere(labeled == i)
    if len(pts) > 50:
        ymin, xmin = pts.min(axis=0)
        ymax, xmax = pts.max(axis=0)
        print(f"Component {i}: x=[{xmin}, {xmax}] (w={xmax-xmin+1}) y=[{ymin}, {ymax}] (h={ymax-ymin+1})")

