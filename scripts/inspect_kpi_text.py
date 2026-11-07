from PIL import Image
import numpy as np

img = Image.open('scripts/kpi_1.png').convert('RGB')
arr = np.array(img)
h, w, _ = arr.shape
print(f"kpi_1 size: {w}x{h}")

# Background of card is #ffffff and border is #d1d6cd
# Let's inspect where dark pixels are in kpi_1
for y in range(0, h, 10):
    row = arr[y, :]
    dark = (row[:, 0] < 100) & (row[:, 1] < 100) & (row[:, 2] < 100)
    if dark.sum() > 3:
        print(f"y={y:3d}: dark pixels={dark.sum()}")

