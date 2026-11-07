from PIL import Image
import numpy as np

img = Image.open('ref_screens/Login.png').convert('RGB')
arr = np.array(img)

# Card top is 157, left is 358.
# Find exact y of:
# 1. "Sign In" text (green pixels #2a5d34)
# 2. "Email" text
# 3. Email input box (border #183e2c)
# 4. "Password" text
# 5. Password input box
# 6. Login button (#346147)

for y in range(157, 577):
    # sign in text:
    green = (arr[y, 400:700, 0] < 50) & (arr[y, 400:700, 1] > 80) & (arr[y, 400:700, 1] < 110) & (arr[y, 400:700, 2] < 60)
    # input border:
    border = (np.abs(arr[y, 400:700, 0] - 0x18) < 10) & (np.abs(arr[y, 400:700, 1] - 0x3e) < 10) & (np.abs(arr[y, 400:700, 2] - 0x2c) < 10)
    # button:
    btn = (np.abs(arr[y, 400:700, 0] - 0x34) < 10) & (np.abs(arr[y, 400:700, 1] - 0x61) < 10) & (np.abs(arr[y, 400:700, 2] - 0x47) < 10)
    
    if green.sum() > 5 and y < 250:
        print(f"Sign In text at y={y}")
    if border.sum() > 50:
        print(f"Input border at y={y}")
    if btn.sum() > 50:
        print(f"Button at y={y}")

