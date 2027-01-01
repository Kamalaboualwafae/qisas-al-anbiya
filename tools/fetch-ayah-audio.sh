#!/usr/bin/env bash
# Fetch the 826 ayahs the app uses from everyayah.com (Alafasy 64kbps) and encode to Opus 24k mono.
# Writes assets/audio/SSSAAA.ogg (surah and ayah zero-padded to 3 digits).
set -e
CDN=${CDN:-https://everyayah.com/data/Alafasy_64kbps}
DEST=${DEST:-assets/audio}
mkdir -p "$DEST" .cache/mp3
node -e '
global.window={};require("./assets/data.js");
const k=Object.keys(window.DATA.verses);
console.log(k.map(x=>{const [s,a]=x.split(":");return String(s).padStart(3,"0")+String(a).padStart(3,"0");}).join("\n"));
' > .cache/files.txt
cat .cache/files.txt | xargs -P 16 -I{} sh -c 'for i in 1 2 3; do curl -sfS -o .cache/mp3/{}.mp3 '"$CDN"'/{}.mp3 && break; sleep 1; done'
ls .cache/mp3/*.mp3 | xargs -P 8 -I{} sh -c 'b=$(basename {} .mp3); ffmpeg -v error -y -i {} -ac 1 -ar 48000 -c:a libopus -b:a 24k -application voip '"$DEST"'/$b.ogg'
ls "$DEST" | wc -l   # expect 826
