from PIL import Image

img = Image.open('ref_screens/Sales Orders.png')
w, h = img.size
print(f"Sales Orders size: {w}x{h}")

# Crop top nav & heading & alerts
crop1 = img.crop((256, 0, 1400, 320))
crop1.save('scripts/so_top.png')

# Crop middle
crop2 = img.crop((256, 320, 1400, 680))
crop2.save('scripts/so_middle.png')

# Crop bottom
crop3 = img.crop((256, 680, 1400, 1002))
crop3.save('scripts/so_bottom.png')

print("Saved sales orders crops.")

