# TinyASR Web Demo (with Save Transcript)

Offline speech-to-text in the browser, powered by TinyASR.

## Features
- Runs entirely in the browser (WebAssembly)
- Audio never leaves your device
- **Save transcript** button that downloads a .txt file
- Save audio as WAV
- Supports many languages (models download on first use)

## Enable GitHub Pages
1. Go to this repo → **Settings** → **Pages**
2. Source: **Deploy from a branch**
3. Branch: **main** / **root**
4. Save

Your site will be at: https://paappraiser.github.io/tinyasr-web/

## Local use
```bash
python3 -m http.server 8000
# open http://localhost:8000/
```

## Models
Language packs (~30 MB) are downloaded automatically from Hugging Face on first use and cached in the browser.

## Note
The complete index.html with the Save Transcript button is in the local archive from this chat. Upload the full files (especially the .wasm files and complete index.html) for the working demo.

## License
Based on TinyASR (Apache-2.0) by dkaraush / Telegram.
https://github.com/dkaraush/tinyasr
