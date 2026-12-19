#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
APP_DIR="$ROOT_DIR/engineering-app"
ANDROID_DIR="$APP_DIR/android"
MAIN_ACTIVITY="$ANDROID_DIR/app/src/main/java/ir/ilianalift/app/MainActivity.java"

cd "$APP_DIR"

if [ ! -d "$ANDROID_DIR" ]; then
  npx cap add android
fi

mkdir -p "$(dirname "$MAIN_ACTIVITY")"
cat > "$MAIN_ACTIVITY" <<'JAVA'
package ir.ilianalift.app;

import android.os.Bundle;
import android.webkit.CookieManager;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WebView webView = getBridge().getWebView();
        if (webView != null) {
            // The API is hosted on api.ilianalift.ir; allow its Secure,
            // SameSite=None session cookie inside this app's WebView.
            CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true);
        }
    }
}
JAVA

npx cap sync android

# Apply the official company logo to Android launcher icons after Capacitor sync.
# The same source image is used by the website, PWA manifests, and native APK.
LOGO_ASSET="$APP_DIR/public/images/brand/official-logo.webp"
test -s "$LOGO_ASSET" || { echo "Missing official IlianaLift logo asset: $LOGO_ASSET"; exit 1; }

for density in mdpi hdpi xhdpi xxhdpi xxxhdpi; do
    icon_dir="$ANDROID_DIR/app/src/main/res/mipmap-$density"
    mkdir -p "$icon_dir"
    # Keep one Android resource per launcher icon name. Capacitor creates PNG defaults;
    # remove those before installing the official WebP assets to avoid AAPT duplicate resources.
    rm -f "$icon_dir/ic_launcher.png" "$icon_dir/ic_launcher_round.png"
    cp "$LOGO_ASSET" "$icon_dir/ic_launcher.webp"
    cp "$LOGO_ASSET" "$icon_dir/ic_launcher_round.webp"
done

# Android 8+ adaptive icons use the same official emblem as their foreground.
mkdir -p "$ANDROID_DIR/app/src/main/res/drawable-nodpi"
cp "$LOGO_ASSET" "$ANDROID_DIR/app/src/main/res/drawable-nodpi/iliana_launcher_foreground.webp"
mkdir -p "$ANDROID_DIR/app/src/main/res/mipmap-anydpi-v26"
cat > "$ANDROID_DIR/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml" <<'XML'
<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@android:color/white" />
    <foreground android:drawable="@drawable/iliana_launcher_foreground" />
</adaptive-icon>
XML
cp "$ANDROID_DIR/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml" "$ANDROID_DIR/app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml"


# Register a private app deep link so Google OAuth returns to this Android app,
# rather than attempting to load the WebView's https://localhost URL in Chrome.
MANIFEST="$ANDROID_DIR/app/src/main/AndroidManifest.xml"
python3 - "$MANIFEST" <<'PY'
import pathlib
import re
import sys

manifest_path = pathlib.Path(sys.argv[1])
content = manifest_path.read_text(encoding="utf-8")
if 'android:scheme="ilianalift"' not in content:
    pattern = re.compile(r'(<activity\b[^>]*>)(.*?)(</activity>)', re.DOTALL)
    activities = list(pattern.finditer(content))
    match = next((item for item in activities if "android.intent.action.MAIN" in item.group(2) and "android.intent.category.LAUNCHER" in item.group(2)), None)
    if match is None:
        match = next((item for item in activities if "MainActivity" in item.group(1)), None)
    if match is None:
        raise SystemExit("Could not locate the launcher activity in AndroidManifest.xml")
    intent_filter = """
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="ilianalift" android:host="auth" android:path="/callback" />
            </intent-filter>
"""
    content = content[:match.start()] + match.group(1) + match.group(2) + intent_filter + match.group(3) + content[match.end():]
    manifest_path.write_text(content, encoding="utf-8")
PY
