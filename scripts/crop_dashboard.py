from PIL import Image

img = Image.open('ref_screens/Sales Performance Dashboard.png')

# 1. Top nav header
nav = img.crop((256, 0, 1400, 64))
nav.save('scripts/dash_nav.png')

# 2. Page title & filters
filters = img.crop((256, 64, 1400, 200))
filters.save('scripts/dash_filters.png')

# 3. KPI Cards
kpis = img.crop((256, 200, 1400, 360))
kpis.save('scripts/dash_kpis.png')

# 4. Middle charts
charts = img.crop((256, 360, 1400, 640))
charts.save('scripts/dash_charts.png')

# 5. Bottom tables
tables = img.crop((256, 640, 1400, 977))
tables.save('scripts/dash_tables.png')

print("Saved dashboard crops.")

