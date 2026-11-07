from PIL import Image

img = Image.open('scripts/dash_charts.png')
w, h = img.size
print(f"dash_charts size: {w}x{h}")

# The 3 cards:
# Card 1: x=[20, 335]
# Card 2: x=[355, 690]
# Card 3: x=[710, 1060]
c1 = img.crop((0, 0, 350, h))
c1.save('scripts/chart_c1.png')

c2 = img.crop((350, 0, 710, h))
c2.save('scripts/chart_c2.png')

c3 = img.crop((710, 0, w, h))
c3.save('scripts/chart_c3.png')

print("Saved chart cards.")

