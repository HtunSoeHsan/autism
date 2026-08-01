import requests
import base64
import io
from PIL import Image, ImageDraw, ImageFont

# Create a 300x100 white image
img = Image.new('RGB', (300, 100), color='white')
d = ImageDraw.Draw(img)

# Load the system Myanmar font
try:
    font = ImageFont.truetype("/usr/share/fonts/truetype/noto/NotoSansMyanmar-Regular.ttf", 36)
except Exception as e:
    print("Failed to load custom font, falling back to default:", e)
    font = ImageFont.load_default()

# Draw the Myanmar word "မင်္ဂလာပါ" (Mingalabar) in black text
d.text((30, 25), "နေကောင်းလား", fill="black", font=font)

# Convert to base64
img_byte_arr = io.BytesIO()
img.save(img_byte_arr, format='PNG')
img_bytes = img_byte_arr.getvalue()
b64_image = "data:image/png;base64," + base64.b64encode(img_bytes).decode('utf-8')

payload = {
    "image_base64": b64_image
}

print("Sending vision test request (Myanmar Word 'မင်္ဂလာပါ' rendering) to http://localhost:8001/api/analyze-drawing...")
try:
    r = requests.post("http://127.0.0.1:8001/api/analyze-drawing", json=payload)
    print("Status code:", r.status_code)
    print("Response text:", r.text)
except Exception as e:
    print("Error connecting to server:", e)
