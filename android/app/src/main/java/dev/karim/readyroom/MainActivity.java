package dev.karim.readyroom;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/**
 * The whole app is the page: a WebView on the copy of ready-room-v2.html that ships in
 * assets/www. Nothing is fetched from the network, so the app works with the phone offline.
 *
 * The one piece of native plumbing the page actually needs is the file picker: the tool
 * textures faces from the user's own photos, and a WebView cannot open the Android picker
 * on its own.
 */
public class MainActivity extends Activity {
    private static final int PICK_FILE = 1001;

    private WebView web;
    private ValueCallback<Uri[]> pendingPick;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);        // the page remembers tool values in localStorage
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        // The page runs from file:// inside the APK, and it fetches its own HDR environment files
        // (models-data/hdri/*.hdr) the way it does on the web. Android blocks that by default - a
        // file:// page may not read another file:// URL - so the environment backgrounds failed
        // silently in the APK while everything else worked. Only local files are opened up:
        // setAllowUniversalAccessFromFileURLs stays off, so a file:// page still cannot reach the
        // network or any other origin.
        s.setAllowFileAccessFromFileURLs(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setSupportZoom(false);             // the page draws its own canvas; pinch is handled there

        web.setWebViewClient(new WebViewClient());
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (pendingPick != null) pendingPick.onReceiveValue(null);
                pendingPick = cb;
                try {
                    Intent i = params.createIntent();
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    startActivityForResult(i, PICK_FILE);
                    return true;
                } catch (Exception e) {
                    pendingPick = null;
                    return false;
                }
            }
        });

        setContentView(web);
        web.loadUrl("file:///android_asset/www/ready-room-v2.html");
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == PICK_FILE) {
            Uri[] out = null;
            if (res == RESULT_OK && data != null) {
                if (data.getClipData() != null) {
                    int n = data.getClipData().getItemCount();
                    out = new Uri[n];
                    for (int i = 0; i < n; i++) out[i] = data.getClipData().getItemAt(i).getUri();
                } else if (data.getData() != null) {
                    out = new Uri[] { data.getData() };
                }
            }
            if (pendingPick != null) {
                pendingPick.onReceiveValue(out);
                pendingPick = null;
            }
            return;
        }
        super.onActivityResult(req, res, data);
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }
}
