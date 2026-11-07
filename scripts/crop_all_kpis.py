from PIL import Image
import numpy as np

img = Image.open('ref_screens/Sales Performance Dashboard.png')
# KPI area: y=[195, 345], x=[256, 1400]
kpi_strip = img.crop((256, 195, 1400, 345))
kpi_strip.save('scripts/all_kpis_strip.png')

# Find the 6 white cards by detecting columns where background is white (#ffffff)
arr = np.array(kpi_strip.convert('RGB'))
is_white = (arr[50, :, 0] > 250) & (arr[50, :, 1] > 250) & (arr[50, :, 2] > 250)
diff = np.diff(is_white.astype(int))
starts = np.where(diff == 1)[0] + 1
ends = np.where(diff == -1)[0]
if is_white[0]:
    starts = np.insert(starts, 0, 0)
if is_white[-1]:
    ends = np.append(ends, len(is_white)-1)

print(f"Detected {len(starts)} white card regions:")
for idx, (s, e) in enumerate(zip(starts, ends)):
    w = e - s + 1
    if w > 50:
        print(f"Card {idx}: x=[{s}, {e}] (w={w})")
        card = kpi_strip.crop((s-2, 0, e+2, 150))
        card.save(f"scripts/kpi_card_{idx}.png")

