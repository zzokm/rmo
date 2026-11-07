from PIL import Image

img = Image.open('ref_screens/Leads.png')
w, h = img.size
print(f"Leads size: {w}x{h}")

# Workspace is x=[256, 1400], y=[0, 911]
# Crop top nav & heading
crop1 = img.crop((256, 0, 1400, 160))
crop1.save('scripts/leads_top.png')

# Crop middle main area
crop2 = img.crop((256, 160, 1400, 550))
crop2.save('scripts/leads_middle.png')

# Crop bottom area
crop3 = img.crop((256, 550, 1400, 911))
crop3.save('scripts/leads_bottom.png')

print("Saved leads crops.")

