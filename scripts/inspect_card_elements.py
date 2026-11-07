from PIL import Image
import numpy as np

card = Image.open('scripts/login_card_crop.png').convert('RGB')
arr = np.array(card)
h, w, _ = arr.shape
print(f"Card image size: {w}x{h}")

# Let's inspect rows for elements inside the card
# The card left is 355, top is 155 in full image
# Let's find dark pixels (text, inputs, button) inside card
for y in range(0, h, 10):
    row = arr[y, :]
    non_card = (np.abs(row[:, 0] - 0xe1) > 10) | (np.abs(row[:, 1] - 0xe3) > 10) | (np.abs(row[:, 2] - 0xde) > 10)
    indices = np.where(non_card)[0]
    if len(indices) > 20:
        c_min, c_max = indices[0], indices[-1]
        sample = row[w//2]
        print(f"y_rel={y:3d} (y_abs={155+y:3d}): x=[{c_min:3d}, {c_max:3d}] (w={c_max-c_min+1:3d}) center_color=#{sample[0]:02x}{sample[1]:02x}{sample[2]:02x}")

