from PIL import Image
img = Image.open('ref_screens/Login.png')
crop = img.crop((440, 45, 660, 155))
crop.save('scripts/logo_crop.png')
print("Saved logo_crop.png")

