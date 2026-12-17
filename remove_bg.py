from PIL import Image
import os

img_path = r"C:\Users\iT LOGIX\.gemini\antigravity-ide\scratch\Briefly\frontend\public\logo.png"
img = Image.open(img_path).convert("RGBA")
data = img.getdata()

new_data = []
target_color = (3, 33, 74)
threshold = 100 # high threshold because of compression artifacts around text

for item in data:
    if abs(item[0]-target_color[0]) < threshold and abs(item[1]-target_color[1]) < threshold and abs(item[2]-target_color[2]) < threshold:
        new_data.append((255, 255, 255, 0))
    else:
        new_data.append(item)

img.putdata(new_data)
img.save(img_path)
print("done")
