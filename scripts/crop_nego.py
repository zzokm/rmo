from PIL import Image

img = Image.open('ref_screens/Negotiation Management.png')
w, h = img.size
print(f"Negotiations size: {w}x{h}")

# Crop top nav & heading
crop1 = img.crop((256, 0, 1400, 150))
crop1.save('scripts/nego_top.png')

# Crop middle table & cards
crop2 = img.crop((256, 150, 1400, 480))
crop2.save('scripts/nego_middle.png')

# Crop bottom
crop3 = img.crop((256, 480, 1400, 768))
crop3.save('scripts/nego_bottom.png')

print("Saved negotiations crops.")

