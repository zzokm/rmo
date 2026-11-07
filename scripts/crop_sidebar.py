from PIL import Image
import numpy as np

img = Image.open('ref_screens/Sales Performance Dashboard.png')
sidebar = img.crop((0, 0, 256, 977))
sidebar.save('ref_screens/sidebar_ref.png')
print("Saved sidebar_ref.png")

