from PIL import Image
import numpy as np

img = Image.open('ref_screens/Login.png').convert('RGB')
arr = np.array(img)

# 1. Sign In text
mask_signin = (arr[205:239, 358:742, 0] < 50) & (arr[205:239, 358:742, 1] > 80) & (arr[205:239, 358:742, 1] < 110) & (arr[205:239, 358:742, 2] < 60)
y_si, x_si = np.where(mask_signin)
print(f"Sign In: x=[{358+x_si.min()}, {358+x_si.max()}] (w={x_si.max()-x_si.min()+1}), y=[{205+y_si.min()}, {205+y_si.max()}] (h={y_si.max()-y_si.min()+1})")

# 2. Email label (black text between 240 and 295)
mask_el = (arr[250:295, 358:742, 0] < 30) & (arr[250:295, 358:742, 1] < 30) & (arr[250:295, 358:742, 2] < 30)
y_el, x_el = np.where(mask_el)
print(f"Email label: x=[{358+x_el.min()}, {358+x_el.max()}], y=[{250+y_el.min()}, {250+y_el.max()}]")

# 3. Email input border (y in 296-342)
mask_inp1 = (np.abs(arr[296:343, 358:742, 0] - 0x18) < 10) & (np.abs(arr[296:343, 358:742, 1] - 0x3e) < 10)
y_i1, x_i1 = np.where(mask_inp1)
print(f"Email input: x=[{358+x_i1.min()}, {358+x_i1.max()}] (w={x_i1.max()-x_i1.min()+1}), y=[{296+y_i1.min()}, {296+y_i1.max()}] (h={y_i1.max()-y_i1.min()+1})")

# 4. Password label (black text between 350 and 390)
mask_pl = (arr[350:390, 358:742, 0] < 30) & (arr[350:390, 358:742, 1] < 30) & (arr[350:390, 358:742, 2] < 30)
y_pl, x_pl = np.where(mask_pl)
print(f"Password label: x=[{358+x_pl.min()}, {358+x_pl.max()}], y=[{350+y_pl.min()}, {350+y_pl.max()}]")

# 5. Password input border (y in 391-437)
mask_inp2 = (np.abs(arr[391:438, 358:742, 0] - 0x18) < 10) & (np.abs(arr[391:438, 358:742, 1] - 0x3e) < 10)
y_i2, x_i2 = np.where(mask_inp2)
print(f"Password input: x=[{358+x_i2.min()}, {358+x_i2.max()}] (w={x_i2.max()-x_i2.min()+1}), y=[{391+y_i2.min()}, {391+y_i2.max()}] (h={y_i2.max()-y_i2.min()+1})")

# 6. Button (y in 461-508)
mask_btn = (np.abs(arr[461:509, 358:742, 0] - 0x34) < 10) & (np.abs(arr[461:509, 358:742, 1] - 0x61) < 10)
y_b, x_b = np.where(mask_btn)
print(f"Button: x=[{358+x_b.min()}, {358+x_b.max()}] (w={x_b.max()-x_b.min()+1}), y=[{461+y_b.min()}, {461+y_b.max()}] (h={y_b.max()-y_b.min()+1})")

