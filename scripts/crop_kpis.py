from PIL import Image

kpi = Image.open('scripts/dash_kpis.png')
w, h = kpi.size
print(f"dash_kpis size: {w}x{h}")

# In Figma: 6 cards across 1104px
# Let's crop the first 2 cards to see their contents
c1 = kpi.crop((20, 0, 200, h))
c1.save('scripts/kpi_1.png')

c2 = kpi.crop((205, 0, 395, h))
c2.save('scripts/kpi_2.png')

print("Saved kpi crops.")

