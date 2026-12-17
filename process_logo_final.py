from PIL import Image

def process_logos():
    orig_path = r"C:\Users\iT LOGIX\.gemini\antigravity-ide\brain\c835f8c7-56b5-47fa-946e-6a4388052eb4\.user_uploaded\media_1791038409590.png"
    sidebar_path = r"C:\Users\iT LOGIX\.gemini\antigravity-ide\scratch\Briefly\frontend\public\logo.png"
    login_path = r"C:\Users\iT LOGIX\.gemini\antigravity-ide\scratch\Briefly\frontend\public\logo_dark.png"

    img = Image.open(orig_path).convert("RGBA")
    pixels = img.load()
    width, height = img.size
    target_bg = (3, 33, 74)
    bg_threshold = 50
    
    # 1. Replace ALL background-colored pixels with transparent, 
    # EXCEPT for those inside the yellow box.
    # We assume the yellow box is in the first 30% of the image width.
    # So if x > width * 0.35, we can safely replace all navy with transparent.
    # For x <= width * 0.35, we only replace if it's connected to the outside (flood fill).
    
    # Flood fill for the left side (and overall outside)
    stack = [(0, 0), (width-1, 0), (0, height-1), (width-1, height-1)]
    visited = set()
    while stack:
        x, y = stack.pop()
        if (x, y) in visited: continue
        visited.add((x, y))
        r, g, b, a = pixels[x, y]
        if abs(r - target_bg[0]) < bg_threshold and abs(g - target_bg[1]) < bg_threshold and abs(b - target_bg[2]) < bg_threshold:
            pixels[x, y] = (255, 255, 255, 0)
            if x > 0: stack.append((x-1, y))
            if x < width - 1: stack.append((x+1, y))
            if y > 0: stack.append((x, y-1))
            if y < height - 1: stack.append((x, y+1))

    # Now manually sweep the right side of the image (text area) to clear the holes in a, d, A, etc.
    for y in range(height):
        for x in range(int(width * 0.30), width):
            r, g, b, a = pixels[x, y]
            if a > 0:
                if abs(r - target_bg[0]) < bg_threshold and abs(g - target_bg[1]) < bg_threshold and abs(b - target_bg[2]) < bg_threshold:
                    pixels[x, y] = (255, 255, 255, 0)

    img.save(sidebar_path) # MailMind is white, holes are transparent

    # Create logo_dark.png (for login - navy text)
    white_threshold = 180
    for y in range(height):
        for x in range(width):
            r, g, b, a = pixels[x, y]
            if a > 0:
                if r > white_threshold and g > white_threshold and b > white_threshold:
                    pixels[x, y] = (3, 33, 74, a) # Turn white to Navy
                    
    img.save(login_path) # MailMind is navy
    print("Final logos created successfully!")

if __name__ == "__main__":
    process_logos()
