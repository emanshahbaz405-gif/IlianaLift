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
    pattern = re.compile(r'(<activity\\b[^>]*>)(.*?)(</activity>)', re.DOTALL)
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
