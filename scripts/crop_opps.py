from PIL import Image

img = Image.open('ref_screens/Opportunities.png')
w, h = img.size
print(f"Opportunities size: {w}x{h}")

# Crop top nav & heading
crop1 = img.crop((256, 0, 1400, 150))
crop1.save('scripts/opps_top.png')

# Crop kanban pipeline columns
crop2 = img.crop((256, 150, 1400, 480))
crop2.save('scripts/opps_kanban.png')

# Crop bottom detail table
crop3 = img.crop((256, 480, 1400, 804))
crop3.save('scripts/opps_bottom.png')

print("Saved opportunities crops.")

