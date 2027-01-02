# Voice Notes

A simple English voice-to-text notes app. Your voice and notes stay on your device.

**Open the app:** https://paappraiser.github.io/tinyasr-web/

## Features
- One big Record button, set to English
- Notes save automatically on your device
- Edit the text right in the box
- Copy with one tap, or save as a `.txt` file
- Searchable list of past notes
- Transcribe an existing audio file
- Clearer transcript (Whisper) for saved recordings and audio files
- Play a saved recording, or save it as a WAV file
- Level meter while recording, so you can see if the voice is reaching the phone
- Dim screen: blacks out the display while recording, double-tap to return
- Record now, transcribe later: saves audio (about 58 MB per hour) for transcribing afterward
- Keeps the screen awake while recording
- Works offline after the first visit (about 36 MB one-time download)

## Put it on your home screen
- **iPhone:** open in Safari, tap Share, then Add to Home Screen.
- **Android:** open in Chrome and tap Install app, or use the browser menu.

## Files
- `index.html`: the app
- `sw.js`, `manifest.webmanifest`, `icon.svg`: offline support and home screen install
- `engine/`: the speech engine and English model, copied in by `.github/workflows/vendor.yml`. If they are missing, the app downloads them from the official TinyASR sources.

## Credits and license
Speech recognition uses unmodified engine and model files from [tinyasr](https://github.com/dkaraush/tinyasr) by dkaraush / Telegram, under the [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0).

The models were mainly trained on [YODAS v3](https://huggingface.co/datasets/espnet/yodas3) (ESPnet, CC BY 3.0). Speech detection uses [Silero VAD](https://github.com/snakers4/silero-vad) (MIT).
