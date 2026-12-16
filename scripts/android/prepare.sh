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
