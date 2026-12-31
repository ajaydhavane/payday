# App Screenshots & Store Assets

This folder contains the optimized, anonymized WebP screenshots displayed on the Payday website (`website/index.html`) in both **Light** and **OLED Dark** themes.

## Regenerating Assets

Raw phone/tablet screenshots live in `store-assets/raw/` (gitignored so personal data is never committed).

```bash
# 1. Scrub personal info from store-assets/raw/ -> store-assets/cleaned/
python3 store-assets/generator/anonymize.py

# 2. Render Play Store phone slides (1080x1920), Feature Graphic (1024x500),
#    website OG card (1200x630), and optimized website WebPs:
python3 store-assets/generator/render.py --target all

# 3. Optional: when tablet screenshots are added to store-assets/cleaned/tablet-*.png
python3 store-assets/generator/render.py --target tablet7
python3 store-assets/generator/render.py --target tablet10
```

Outputs:
- **Website screenshots:** `website/assets/screenshots/*.webp`
- **Website Open Graph card:** `website/assets/og-image.png`
- **Google Play Store phone slides:** `store-assets/play-store/phone/01-*.png` – `08-*.png`
- **Google Play Store Feature Graphic:** `store-assets/play-store/feature-graphic.png`
