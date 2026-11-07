from PIL import Image

img = Image.open('ref_screens/Quotation Management.png')
w, h = img.size
print(f"Quotations size: {w}x{h}")

# Crop top nav & heading
crop1 = img.crop((256, 0, 1400, 160))
crop1.save('scripts/quotes_top.png')

# Crop middle table & cards
crop2 = img.crop((256, 160, 1400, 520))
crop2.save('scripts/quotes_middle.png')

# Crop bottom
crop3 = img.crop((256, 520, 1400, 766))
crop3.save('scripts/quotes_bottom.png')

print("Saved quotations crops.")

