#!/bin/bash
# Compila y firma el APK de Android (release).
# Requiere: Java 21, Android SDK (ANDROID_HOME, por defecto /opt/android-sdk) y la llave de firma
# descrita en ~/.android/bakman-signing.properties (storeFile, storePassword, keyAlias, keyPassword).
# La llave y sus contraseñas NO viven en el repo. Salida: release/bakman-<versión>.apk
set -euo pipefail
cd "$(dirname "$0")/.."

PROPS="${BAKMAN_SIGNING:-$HOME/.android/bakman-signing.properties}"
[ -f "$PROPS" ] || { echo "Falta $PROPS (storeFile, storePassword, keyAlias, keyPassword)"; exit 1; }
prop() { grep -E "^$1=" "$PROPS" | head -1 | cut -d= -f2-; }

export JAVA_HOME="${JAVA_HOME:-$(dirname "$(dirname "$(readlink -f "$(which java)")")")}"
export ANDROID_HOME="${ANDROID_HOME:-/opt/android-sdk}" ANDROID_SDK_ROOT="${ANDROID_HOME:-/opt/android-sdk}"

VER=$(node -p "require('./app.json').expo.version")
VC=$(node -p "require('./app.json').expo.android.versionCode")

# android/ se genera (no se versiona) y no relee app.json: si existe, se sincroniza la versión.
[ -d android ] || CI=1 npx expo prebuild --platform android --no-install
sed -i "s/versionCode [0-9]\+/versionCode $VC/; s/versionName \"[^\"]*\"/versionName \"$VER\"/" android/app/build.gradle

( cd android && NODE_ENV=production ./gradlew assembleRelease --console=plain )

BT=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
mkdir -p release
TMP=$(mktemp --suffix=.apk)
"$BT/zipalign" -f -p 4 android/app/build/outputs/apk/release/app-release.apk "$TMP"
export KS_PASS="$(prop storePassword)" KEY_PASS="$(prop keyPassword)"
"$BT/apksigner" sign --v4-signing-enabled false \
  --ks "$(prop storeFile)" --ks-key-alias "$(prop keyAlias)" \
  --ks-pass env:KS_PASS --key-pass env:KEY_PASS \
  --out "release/bakman-$VER.apk" "$TMP"
"$BT/apksigner" verify --verbose "release/bakman-$VER.apk" | head -4
rm -f "$TMP"
echo "APK: release/bakman-$VER.apk"
