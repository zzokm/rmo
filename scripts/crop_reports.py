from PIL import Image

img = Image.open('ref_screens/Reports.png')
w, h = img.size
print(f"Reports size: {w}x{h}")

# Crop top nav & heading
crop1 = img.crop((256, 0, 1400, 200))
crop1.save('scripts/rep_top.png')

# Crop middle (Summary Table)
crop2 = img.crop((256, 200, 1400, 700))
crop2.save('scripts/rep_middle.png')

# Crop lower (Forecast & external handoffs)
crop3 = img.crop((256, 700, 1400, 1480))
crop3.save('scripts/rep_bottom.png')

print("Saved reports crops.")

