from PIL import Image

img = Image.open('ref_screens/Price Lists.png')
w, h = img.size
print(f"Price Lists size: {w}x{h}")

# Crop top nav & heading
crop1 = img.crop((256, 0, 1400, 150))
crop1.save('scripts/pl_top.png')

# Crop middle (Approved prices table)
crop2 = img.crop((256, 150, 1400, 520))
crop2.save('scripts/pl_middle.png')

# Crop bottom (Promotional rules table)
crop3 = img.crop((256, 520, 1400, 967))
crop3.save('scripts/pl_bottom.png')

print("Saved price lists crops.")

