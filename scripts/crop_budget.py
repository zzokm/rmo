from PIL import Image

img = Image.open('ref_screens/Annual Budget & Tracking.png')
w, h = img.size
print(f"Budget size: {w}x{h}")

# Crop top nav & heading
crop1 = img.crop((256, 0, 1400, 140))
crop1.save('scripts/budget_top.png')

# Crop middle form and status card
crop2 = img.crop((256, 140, 1400, 520))
crop2.save('scripts/budget_middle.png')

# Crop bottom daily summary report & footer
crop3 = img.crop((256, 520, 1400, 899))
crop3.save('scripts/budget_bottom.png')

print("Saved budget crops.")

