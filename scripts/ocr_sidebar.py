import pytesseract
from PIL import Image

try:
    # check if pytesseract is installed or easyocr
    text = pytesseract.image_to_string(Image.open('ref_screens/sidebar_ref.png'))
    print("OCR Result:")
    print(text)
except Exception as e:
    print("pytesseract error:", e)

