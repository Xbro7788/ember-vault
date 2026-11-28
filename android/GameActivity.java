package com.vault.ember;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ClipData;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.text.InputType;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;
import android.widget.Toast;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Arrays;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONObject;

public class GameActivity extends Activity {
    private static final String GAME_URL = "file:///android_asset/index.html";
    private static final String DEFAULT_FEED = "https://xbro7788.github.io/ember-vault/release/update.json";
    private static final String UPDATE_FILE = "game-update.apk";
    private WebView game;
    private boolean busy;
    private File pendingInstall;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        fullScreen();
        game = new WebView(this);
        game.getSettings().setJavaScriptEnabled(true);
        game.getSettings().setDomStorageEnabled(true);
        game.getSettings().setAllowFileAccess(false);
        game.getSettings().setAllowContentAccess(false);
        game.getSettings().setBlockNetworkLoads(true);
        game.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !GAME_URL.equals(request.getUrl().toString());
            }
        });
        game.addJavascriptInterface(new UpdateBridge(), "VaultAndroid");
        setContentView(game);
        game.loadUrl(GAME_URL);
    }

    private void fullScreen() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) fullScreen();
    }

    @Override protected void onPause() {
        game.evaluateJavascript("window.dispatchEvent(new Event('blur'))", null);
        game.onPause();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        game.onResume();
        if (pendingInstall != null) {
            File file = pendingInstall;
            pendingInstall = null;
            if (Build.VERSION.SDK_INT < 26 || getPackageManager().canRequestPackageInstalls()) install(file);
            else notice("如需安装更新，请在系统设置中授予安装权限。");
        }
    }

    private final class UpdateBridge {
        @JavascriptInterface public void checkForUpdate() {
            runOnUiThread(() -> showUpdateSettings());
        }
    }

    private void showUpdateSettings() {
        if (busy) { notice("正在检查或下载更新。"); return; }
        SharedPreferences preferences = getPreferences(MODE_PRIVATE);
        EditText input = new EditText(this);
        input.setSingleLine(true);
        input.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        input.setHint("https://…/update.json");
        input.setText(preferences.getString("feed", DEFAULT_FEED));
        new AlertDialog.Builder(this).setTitle("检查游戏更新")
            .setMessage("默认从 Ember Vault 的 GitHub Pages 检查更新。")
            .setView(input).setNegativeButton("取消", null)
            .setPositiveButton("检查", (dialog, which) -> {
                String address = input.getText().toString().trim();
                try { secureUrl(address); }
                catch (Exception error) { notice("请输入有效的 HTTPS 地址。"); return; }
                preferences.edit().putString("feed", address).apply();
                check(address);
            }).show();
    }

    private static URL secureUrl(String address) throws Exception {
        URL url = new URL(address);
        if (!"https".equals(url.getProtocol()) || url.getHost().isEmpty() || url.getUserInfo() != null) {
            throw new IllegalArgumentException("需要 HTTPS 地址");
        }
        return url;
    }

    private static HttpsURLConnection connect(URL url) throws Exception {
        HttpsURLConnection connection = (HttpsURLConnection) url.openConnection();
        connection.setInstanceFollowRedirects(false);
        connection.setConnectTimeout(12000);
        connection.setReadTimeout(15000);
        if (connection.getResponseCode() != 200) {
            connection.disconnect();
            throw new IllegalStateException("发布服务器返回错误");
        }
        return connection;
    }

    private void check(String address) {
        busy = true;
        notice("正在检查更新…");
        new Thread(() -> {
            try {
                URL feed = secureUrl(address);
                HttpsURLConnection connection = connect(feed);
                JSONObject manifest;
                try (InputStream in = connection.getInputStream()) {
                    ByteArrayOutputStream out = new ByteArrayOutputStream();
                    byte[] buffer = new byte[4096];
                    int length;
                    while ((length = in.read(buffer)) != -1) {
                        if (out.size() + length > 65536) throw new IllegalStateException("清单过大");
                        out.write(buffer, 0, length);
                    }
                    manifest = new JSONObject(new String(out.toByteArray(), StandardCharsets.UTF_8));
                } finally { connection.disconnect(); }
                long version = manifest.getLong("versionCode");
                String versionName = manifest.optString("versionName", Long.toString(version));
                if (version <= versionCode(installed())) {
                    runOnUiThread(() -> { busy = false; notice("当前已是最新版本。"); });
                    return;
                }
                URL apk = secureUrl(new URL(feed, manifest.getString("apk")).toString());
                String checksum = manifest.getString("sha256");
                if (!checksum.matches("[0-9a-fA-F]{64}")) throw new IllegalStateException("缺少有效的 SHA-256");
                runOnUiThread(() -> {
                    busy = false;
                    new AlertDialog.Builder(this).setTitle("发现版本 " + versionName)
                        .setMessage("下载安装包后由 Android 确认覆盖安装。")
                        .setNegativeButton("取消", null)
                        .setPositiveButton("下载", (dialog, which) -> download(apk, checksum, version)).show();
                });
            } catch (Exception error) { failed("检查失败，请确认网络和更新清单地址。"); }
        }, "update-check").start();
    }

    private void download(URL url, String checksum, long expectedVersion) {
        if (busy) return;
        busy = true;
        notice("正在下载更新…");
        new Thread(() -> {
            File temp = new File(getCacheDir(), "game-update-pending.apk");
            File ready = new File(getCacheDir(), UPDATE_FILE);
            try {
                HttpsURLConnection connection = connect(url);
                MessageDigest digest = MessageDigest.getInstance("SHA-256");
                try (InputStream in = connection.getInputStream(); FileOutputStream out = new FileOutputStream(temp)) {
                    byte[] buffer = new byte[32768];
                    long total = 0;
                    int length;
                    while ((length = in.read(buffer)) != -1) {
                        total += length;
                        if (total > 150L * 1024 * 1024) throw new IllegalStateException("安装包过大");
                        digest.update(buffer, 0, length);
                        out.write(buffer, 0, length);
                    }
                } finally { connection.disconnect(); }
                StringBuilder actual = new StringBuilder(64);
                for (byte value : digest.digest()) actual.append(String.format(java.util.Locale.ROOT, "%02x", value & 255));
                if (!actual.toString().equalsIgnoreCase(checksum)) throw new IllegalStateException("SHA-256 不匹配");
                PackageInfo archive = getPackageManager().getPackageArchiveInfo(temp.getPath(), PackageManager.GET_SIGNATURES);
                PackageInfo current = installed();
                if (archive == null || !getPackageName().equals(archive.packageName)
                    || versionCode(archive) != expectedVersion || expectedVersion <= versionCode(current)
                    || archive.signatures == null || !Arrays.equals(archive.signatures, current.signatures)) {
                    throw new IllegalStateException("安装包身份校验失败");
                }
                if (!temp.renameTo(ready)) throw new IllegalStateException("无法写入安装包");
                runOnUiThread(() -> { busy = false; requestInstall(ready); });
            } catch (Exception error) { failed("更新包下载或校验失败。"); }
            finally { temp.delete(); }
        }, "update-download").start();
    }

    private PackageInfo installed() throws PackageManager.NameNotFoundException {
        return getPackageManager().getPackageInfo(getPackageName(), PackageManager.GET_SIGNATURES);
    }

    private static long versionCode(PackageInfo info) {
        return Build.VERSION.SDK_INT >= 28 ? info.getLongVersionCode() : info.versionCode;
    }

    private void requestInstall(File file) {
        if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
            new AlertDialog.Builder(this).setTitle("允许安装更新")
                .setMessage("请在 Android 设置中允许余烬回廊安装更新。")
                .setNegativeButton("取消", null).setPositiveButton("打开设置", (dialog, which) -> {
                    pendingInstall = file;
                    try {
                        startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                            Uri.parse("package:" + getPackageName())));
                    } catch (RuntimeException error) {
                        pendingInstall = null;
                        notice("设备未提供对应的安装设置。");
                    }
                }).show();
        } else install(file);
    }

    private void install(File file) {
        Uri uri = Uri.parse("content://" + getPackageName() + ".update/" + file.getName());
        Intent intent = new Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.android.package-archive");
        intent.setClipData(ClipData.newRawUri("update", uri));
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        try { startActivity(intent); }
        catch (RuntimeException error) { notice("设备未提供 APK 安装器。"); }
    }

    private void notice(String text) {
        Toast.makeText(this, text, Toast.LENGTH_LONG).show();
    }

    private void failed(String text) {
        runOnUiThread(() -> { busy = false; notice(text); });
    }
}
