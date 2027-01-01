#!/usr/bin/env bash
# Build qisas-al-anbiya APK with aapt2 + d8 + zipalign + apksigner.
# Needs: Android build-tools 34 (aapt2, d8, zipalign, apksigner), platform android.jar (API 35),
#        a JDK or the Eclipse compiler (ecj) if javac is unavailable.
set -e
BT=${BT:-/workspace/sdk/android-14}            # build-tools dir
JAR=${JAR:-/workspace/sdk/android-35/android.jar}
KS=${KS:-/workspace/build/kamal-release.jks}   # signing key (NOT in the repo)
KS_PASS=${KS_PASS:-kamal2026}
OUT=${OUT:-build}

rm -rf "$OUT"; mkdir -p "$OUT/classes" "$OUT/dex"
"$BT/aapt2" compile --dir res -o "$OUT/res.zip"
"$BT/aapt2" link -o "$OUT/base.apk" -I "$JAR" --manifest AndroidManifest.xml -A assets \
  --min-sdk-version 24 --target-sdk-version 34 -0 ogg "$OUT/res.zip"

if command -v javac >/dev/null; then
  javac -nowarn -source 1.8 -target 1.8 -bootclasspath "$JAR" -d "$OUT/classes" \
    java/com/kamal/prophets/*.java
else
  java -jar "${ECJ:-/workspace/sdk/ecj.jar}" -source 1.8 -target 1.8 -nowarn \
    -bootclasspath "$JAR" -d "$OUT/classes" java/com/kamal/prophets/*.java
fi

"$BT/d8" --lib "$JAR" --min-api 24 --output "$OUT/dex" "$OUT"/classes/com/kamal/prophets/*.class
(cd "$OUT/dex" && zip -q ../base.apk classes.dex)
"$BT/zipalign" -p -f 4 "$OUT/base.apk" "$OUT/aligned.apk"
"$BT/apksigner" sign --ks "$KS" --ks-pass "pass:$KS_PASS" --key-pass "pass:$KS_PASS" \
  --ks-key-alias kamal --min-sdk-version 24 --v1-signing-enabled true --v2-signing-enabled true \
  --out qisas-al-anbiya-v1.5.apk "$OUT/aligned.apk"
"$BT/apksigner" verify qisas-al-anbiya-v1.5.apk && echo "OK: qisas-al-anbiya-v1.5.apk"
