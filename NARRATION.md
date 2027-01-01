# Rawi (narrator) audio — how the voice works

The narrator voice is pre-rendered with `tools speak --voice Charon` (the same voice as the
Prophets video series), NOT the device TTS. Files live in `assets/voice/<id>.ogg`.

- Unit ids and their exact text: `narration/manifest.json` and `narration/txt/<id>.txt`.
- 159 units: one `intro` per prophet (title + summary) and one unit per section (heading + prose).
- Numbering is sequential over `DATA.prophets` in `assets/data.js`: 1 intro + 1 per section, per prophet.
- The app computes the same ids in `assets/app.js` (`unitStart()` + `pad3()`), plays
  `assets/voice/<id>.ogg`, and only falls back to Android TTS when a file is missing.
- Quran ayahs are separate: `assets/audio/SSSAAA.ogg` (Alafasy), played between narration units.

To rebuild with the real voice: drop the 159 `<id>.ogg` files into `assets/voice/`,
check `ls assets/voice | wc -l` is 159, then run `./build.sh`.
