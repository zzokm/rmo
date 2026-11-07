from PIL import Image
import numpy as np

img = Image.open('ref_screens/Login.png').convert('RGB')
arr = np.array(img)

# Let's see the colors in Login.png
# What is the outer frame border?
print("Top-left pixel (0,0):", f"#{arr[0,0,0]:02x}{arr[0,0,1]:02x}{arr[0,0,2]:02x}")
print("Inner background (50,50):", f"#{arr[50,50,0]:02x}{arr[50,50,1]:02x}{arr[50,50,2]:02x}")

# Let's check card bounds:
# Search for card border or fill
# In Figma rmo figma:
# Rectangle 45: 379x415 rad=20 fill=#e1e3de stroke=#2a5d34(1px)
# Let's find exactly where Rectangle 45 is located in Login.png:
card_fill = np.array([0xe1, 0xe3, 0xde])
# find bounding box where color is close to #e1e3de
diff = np.abs(arr.astype(int) - card_fill).sum(axis=2)
card_mask = diff < 5
y_indices, x_indices = np.where(card_mask)
print(f"Card bounds in Login.png: x=[{x_indices.min()}, {x_indices.max()}] (w={x_indices.max()-x_indices.min()+1}), y=[{y_indices.min()}, {y_indices.max()}] (h={y_indices.max()-y_indices.min()+1})")

# Let's find RMO 1 (logo) position
# Logo has dark forest green pixels #2a5d34 or black
logo_mask = (arr[:, :, 0] < 50) & (arr[:, :, 1] > 60) & (arr[:, :, 1] < 120) & (arr[:, :, 2] < 70)
y_logo, x_logo = np.where(logo_mask)
if len(y_logo) > 0:
    print(f"Green pixels in Login.png: y=[{y_logo.min()}, {y_logo.max()}], x=[{x_logo.min()}, {x_logo.max()}]")

