from PIL import Image
import numpy as np

ref = np.array(Image.open('ref_screens/Login.png').convert('RGB'), dtype=np.float32)
ren = np.array(Image.open('screenshots/Login.png').convert('RGB'), dtype=np.float32)

diff = np.abs(ref - ren)
mismatch = np.any(diff > 20, axis=2)
y_mismatch, x_mismatch = np.where(mismatch)
print(f"Total mismatching pixels: {len(y_mismatch)} / {mismatch.size} ({(len(y_mismatch)/mismatch.size)*100:.2f}%)")

# Check which regions have mismatches:
# 1. Top canvas border: y in [0, 5]
top_border = mismatch[:5, :].sum()
# 2. Logo region: y in [30, 160]
logo_region = mismatch[30:160, :].sum()
# 3. Card region: y in [155, 580]
card_region = mismatch[155:580, :].sum()
# 4. Bottom canvas: y > 580
bottom_region = mismatch[580:, :].sum()

print(f"Top border mismatches: {top_border}")
print(f"Logo region mismatches: {logo_region}")
print(f"Card region mismatches: {card_region}")
print(f"Bottom region mismatches: {bottom_region}")

# Let's inspect logo bounds in ref vs ren
ref_logo_mask = (ref[30:160, :, 0] < 50) & (ref[30:160, :, 1] > 60) & (ref[30:160, :, 1] < 120)
ren_logo_mask = (ren[30:160, :, 0] < 50) & (ren[30:160, :, 1] > 60) & (ren[30:160, :, 1] < 120)
y_ref, x_ref = np.where(ref_logo_mask)
y_ren, x_ren = np.where(ren_logo_mask)
print(f"Ref logo: x=[{x_ref.min()}, {x_ref.max()}], y=[{30+y_ref.min()}, {30+y_ref.max()}]")
print(f"Ren logo: x=[{x_ren.min()}, {x_ren.max()}], y=[{30+y_ren.min()}, {30+y_ren.max()}]")

# Let's inspect card position in ref vs ren
ref_card_mask = (np.abs(ref[150:580, :, 0] - 0xe1) < 5) & (np.abs(ref[150:580, :, 1] - 0xe3) < 5)
ren_card_mask = (np.abs(ren[150:580, :, 0] - 0xe1) < 5) & (np.abs(ren[150:580, :, 1] - 0xe3) < 5)
y_rc, x_rc = np.where(ref_card_mask)
y_nc, x_nc = np.where(ren_card_mask)
print(f"Ref card: x=[{x_rc.min()}, {x_rc.max()}], y=[{150+y_rc.min()}, {150+y_rc.max()}]")
print(f"Ren card: x=[{x_nc.min()}, {x_nc.max()}], y=[{150+y_nc.min()}, {150+y_nc.max()}]")

