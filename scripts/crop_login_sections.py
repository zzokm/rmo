from PIL import Image
img = Image.open('ref_screens/Login.png')
# Crop header region
crop1 = img.crop((350, 40, 750, 180))
crop1.save('scripts/login_header_crop.png')

# Crop card region
crop2 = img.crop((355, 155, 745, 580))
crop2.save('scripts/login_card_crop.png')

print("Cropped login sections.")

