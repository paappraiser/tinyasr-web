# TinyASR Web (with Save transcript)

Speech-to-text that runs in your browser. Your audio stays on your device.

**Open the app:** https://paappraiser.github.io/tinyasr-web/

## How to use
1. Click **Record** and talk, or choose **Transcribe a file**.
2. Click **Save transcript** to download the text as a `.txt` file.

## How it works
`index.html` loads a fixed version of the original TinyASR page and engine from GitHub and adds the Save transcript button. Speech models (about 30-40 MB each) download from Hugging Face when first needed, with GitHub as a backup. An internet connection is needed to open the page.

## Credits and license
Built on [tinyasr](https://github.com/dkaraush/tinyasr) by dkaraush / Telegram, used under the [Apache License 2.0](https://github.com/dkaraush/tinyasr/blob/c2e03f26442ab2e4b9e14c3919a85eede2f86d84/LICENSE). Changes: a Save transcript button, remote loading of the engine and models, and a modified service worker.

The models were mainly trained on [YODAS v3](https://huggingface.co/datasets/espnet/yodas3) (ESPnet, CC BY 3.0). Speech detection uses [Silero VAD](https://github.com/snakers4/silero-vad) (MIT). [kotib.ai](https://kotib.ai/) collaborated on the Uzbek model.
