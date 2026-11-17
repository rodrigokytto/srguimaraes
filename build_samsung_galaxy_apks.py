import os
import shutil
import subprocess
from PIL import Image, ImageDraw

ANDROID_JAR = "/home/ubuntu/android-sdk/platforms/android-34/android.jar"
D8 = "/home/ubuntu/android-sdk/build-tools/34.0.0/d8"
APKSIGNER_JAR = "/home/ubuntu/android-sdk/build-tools/34.0.0/lib/apksigner.jar"
KEYSTORE = "/home/ubuntu/apks/keystore/kytto_release.keystore"
KEYSTORE_PASS = "Kytto2026CasaNova"

APKS_OUT = "/home/ubuntu/apks"
PUBLIC_DOWNLOADS = "/home/ubuntu/projects/Imob_facil/apps/site-imobiliaria/public/downloads"
os.makedirs(APKS_OUT, exist_ok=True)
os.makedirs(PUBLIC_DOWNLOADS, exist_ok=True)

def run(cmd, cwd=None):
    print(f"Executando: {cmd}")
    subprocess.check_call(cmd, shell=True, cwd=cwd)

def create_icon(path, bg_color, text, subtext=""):
    img = Image.new('RGBA', (192, 192), color=bg_color)
    draw = ImageDraw.Draw(img)
    draw.ellipse([8, 8, 184, 184], outline=(255, 255, 255, 220), width=6)
    draw.text((96, 75), text, fill=(255, 255, 255), anchor="mm")
    if subtext:
        draw.text((96, 120), subtext, fill=(255, 255, 255, 220), anchor="mm")
    img.save(path, "PNG")

# ==============================================================================
# 1. APP TÉCNICO RESOLVE (TABLET SAMSUNG GALAXY)
# ==============================================================================
print("\n" + "="*70)
print(">>> CONSTRUINDO APP 1: RESOLVE TÉCNICO (SAMSUNG GALAXY TAB)")
print("="*70)

APP1_DIR = "/tmp/app_resolve_tecnico"
shutil.rmtree(APP1_DIR, ignore_errors=True)
os.makedirs(f"{APP1_DIR}/src/br/com/kytto/resolve/tecnico", exist_ok=True)
os.makedirs(f"{APP1_DIR}/res/values", exist_ok=True)
os.makedirs(f"{APP1_DIR}/res/drawable", exist_ok=True)
os.makedirs(f"{APP1_DIR}/res/layout", exist_ok=True)
os.makedirs(f"{APP1_DIR}/assets/www", exist_ok=True)
os.makedirs(f"{APP1_DIR}/bin", exist_ok=True)
os.makedirs(f"{APP1_DIR}/dex", exist_ok=True)

create_icon(f"{APP1_DIR}/res/drawable/ic_launcher.png", (2, 132, 199, 255), "RESOLVE", "TÉCNICO")

# Manifest
with open(f"{APP1_DIR}/AndroidManifest.xml", "w") as f:
    f.write("""<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="br.com.kytto.resolve.tecnico"
    android:versionCode="25000"
    android:versionName="2.5.0">

    <uses-sdk android:minSdkVersion="26" android:targetSdkVersion="34" />

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />
    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="29" />
    <uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />

    <uses-feature android:name="android.hardware.camera" android:required="false" />
    <uses-feature android:name="android.hardware.location.gps" android:required="false" />
    <uses-feature android:name="android.hardware.touchscreen" android:required="true" />
    <uses-feature android:name="android.hardware.screen.portrait" android:required="false" />
    <uses-feature android:name="android.hardware.screen.landscape" android:required="false" />

    <supports-screens
        android:smallScreens="true"
        android:normalScreens="true"
        android:largeScreens="true"
        android:xlargeScreens="true"
        android:anyDensity="true" />

    <application
        android:label="@string/app_name"
        android:icon="@drawable/ic_launcher"
        android:hardwareAccelerated="true"
        android:largeHeap="true"
        android:usesCleartextTraffic="true"
        android:requestLegacyExternalStorage="true"
        android:theme="@android:style/Theme.DeviceDefault.NoActionBar.Fullscreen">

        <activity
            android:name=".MainActivity"
            android:label="@string/app_name"
            android:configChanges="orientation|screenSize|keyboardHidden|screenLayout"
            android:windowSoftInputMode="adjustResize"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
""")

with open(f"{APP1_DIR}/res/values/strings.xml", "w") as f:
    f.write("""<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">Resolve Técnico</string>
</resources>
""")

# Java Code
with open(f"{APP1_DIR}/src/br/com/kytto/resolve/tecnico/MainActivity.java", "w") as f:
    f.write("""package br.com.kytto.resolve.tecnico;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.webkit.GeolocationPermissions;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ProgressBar;
import android.widget.Toast;

public class MainActivity extends Activity {
    public WebView mWebView;
    public ProgressBar mProgressBar;
    public ValueCallback<Uri[]> mFilePathCallback;
    public final static int FILECHOOSER_RESULTCODE = 101;
    public final static String PRD_URL = "https://casanova.kytto.com.br/tecnico";
    public final static String OFFLINE_URL = "file:///android_asset/www/index.html";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        FrameLayout rootLayout = new FrameLayout(this);
        rootLayout.setLayoutParams(new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));

        mWebView = new WebView(this);
        mWebView.setLayoutParams(new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        rootLayout.addView(mWebView);

        mProgressBar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        mProgressBar.setLayoutParams(new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT, 12));
        mProgressBar.setMax(100);
        rootLayout.addView(mProgressBar);

        setContentView(rootLayout);

        setupWebView();
        mWebView.loadUrl(PRD_URL);
    }

    private void setupWebView() {
        WebSettings settings = mWebView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setGeolocationEnabled(true);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setSupportZoom(true);
        settings.setBuiltInZoomControls(true);
        settings.setDisplayZoomControls(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.JELLY_BEAN_MR1) {
            settings.setMediaPlaybackRequiresUserGesture(false);
        }

        mWebView.setWebViewClient(new ResolveWebViewClient(this));
        mWebView.setWebChromeClient(new ResolveWebChromeClient(this));
    }

    public static class ResolveWebViewClient extends WebViewClient {
        private final MainActivity activity;

        public ResolveWebViewClient(MainActivity act) {
            this.activity = act;
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, String url) {
            if (url.startsWith("tel:") || url.startsWith("whatsapp:") || url.startsWith("geo:") || url.startsWith("mailto:")) {
                try {
                    Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                    activity.startActivity(intent);
                    return true;
                } catch (Exception e) {
                    Toast.makeText(activity, "Aplicativo correspondente não encontrado.", Toast.LENGTH_SHORT).show();
                    return true;
                }
            }
            return false;
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (request.isForMainFrame()) {
                Toast.makeText(activity, "Conectando ao modo local de contingência...", Toast.LENGTH_LONG).show();
                view.loadUrl(OFFLINE_URL);
            }
        }
    }

    public static class ResolveWebChromeClient extends WebChromeClient {
        private final MainActivity activity;

        public ResolveWebChromeClient(MainActivity act) {
            this.activity = act;
        }

        @Override
        public void onProgressChanged(WebView view, int newProgress) {
            activity.mProgressBar.setProgress(newProgress);
            if (newProgress == 100) {
                activity.mProgressBar.setVisibility(View.GONE);
            } else {
                activity.mProgressBar.setVisibility(View.VISIBLE);
            }
        }

        @Override
        public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
            callback.invoke(origin, true, false);
        }

        @Override
        public boolean onShowFileChooser(WebView webView, ValueCallback<Uri[]> filePathCallback, FileChooserParams fileChooserParams) {
            if (activity.mFilePathCallback != null) {
                activity.mFilePathCallback.onReceiveValue(null);
            }
            activity.mFilePathCallback = filePathCallback;
            Intent intent = fileChooserParams.createIntent();
            try {
                activity.startActivityForResult(intent, FILECHOOSER_RESULTCODE);
            } catch (Exception e) {
                activity.mFilePathCallback = null;
                return false;
            }
            return true;
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == FILECHOOSER_RESULTCODE) {
            if (mFilePathCallback != null) {
                Uri[] results = null;
                if (resultCode == Activity.RESULT_OK && data != null) {
                    String dataString = data.getDataString();
                    if (dataString != null) {
                        results = new Uri[]{Uri.parse(dataString)};
                    }
                }
                mFilePathCallback.onReceiveValue(results);
                mFilePathCallback = null;
            }
        } else {
            super.onActivityResult(requestCode, resultCode, data);
        }
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if ((keyCode == KeyEvent.KEYCODE_BACK) && mWebView.canGoBack()) {
            mWebView.goBack();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }
}
""")

# Offline Web Assets for App 1
with open(f"{APP1_DIR}/assets/www/index.html", "w") as f:
    f.write("""<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Resolve Técnico · Tablet Samsung Galaxy</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
    body { background: #0f172a; color: #f8fafc; padding: 16px; }
    .header { background: #0284c7; color: #fff; padding: 18px 24px; border-radius: 12px; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.2); }
    .header h1 { font-size: 22px; font-weight: 800; }
    .badge { background: #38bdf8; color: #082f49; padding: 4px 10px; border-radius: 9999px; font-size: 12px; font-weight: 700; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 16px; margin-top: 16px; }
    .card { background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 18px; }
    .card-title { font-size: 16px; font-weight: 700; color: #38bdf8; margin-bottom: 8px; display: flex; justify-content: space-between; }
    .card-p { font-size: 13px; color: #94a3b8; line-height: 1.5; margin-bottom: 12px; }
    .btn { background: #0284c7; color: #fff; border: none; padding: 10px 16px; border-radius: 8px; font-weight: 700; font-size: 13px; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; }
    .btn-green { background: #16a34a; }
    .btn-amber { background: #d97706; }
    .status-badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 700; }
    .st-andamento { background: #fef3c7; color: #92400e; }
    .st-concluido { background: #dcfce7; color: #166534; }
    .toolbar { margin-top: 20px; display: flex; gap: 10px; flex-wrap: wrap; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>🛠️ Resolve Técnico · Viatura e Campo</h1>
      <p style="font-size: 13px; opacity: 0.9;">Operação de Campo em Tangará da Serra / MT · Tablet Samsung Galaxy</p>
    </div>
    <span class="badge">Viatura 01 · Online</span>
  </div>

  <div class="toolbar">
    <button class="btn btn-green" onclick="window.location.href='https://casanova.kytto.com.br/tecnico'">🔄 Conectar ao Servidor em Produção</button>
    <button class="btn" onclick="alert('Iniciando sincronização de OS e Laudos...')">📥 Sincronizar OS Locais</button>
    <button class="btn btn-amber" onclick="alert('Almoxarifado da Viatura: 34 itens estocados e conferidos.')">📦 Almoxarifado Viatura</button>
  </div>

  <div class="grid">
    <div class="card">
      <div class="card-title">
        <span>OS-2026-089 · Reparo Hidráulico</span>
        <span class="status-badge st-andamento">Em Execução</span>
      </div>
      <p class="card-p">
        <strong>Cliente:</strong> Marcos Silveira (Tarumã)<br>
        <strong>Endereço:</strong> Rua 19-A, nº 450 · Residencial Tarumã<br>
        <strong>Serviço:</strong> Substituição de registro de gaveta 3/4 Docol e teste de estanqueidade.
      </p>
      <button class="btn" onclick="alert('Abrindo checklist e laudo da OS-2026-089')">Visualizar Checklist & Laudo</button>
    </div>

    <div class="card">
      <div class="card-title">
        <span>OS-2026-092 · Manutenção Elétrica</span>
        <span class="status-badge st-concluido">Concluído</span>
      </div>
      <p class="card-p">
        <strong>Cliente:</strong> Dra. Juliana Vasconcelos (Centro)<br>
        <strong>Endereço:</strong> Av. Brasil, nº 880 · Centro<br>
        <strong>Serviço:</strong> Troca de disjuntor bipolar 40A Schneider e balanceamento de fases.
      </p>
      <button class="btn btn-green" onclick="alert('Certificado de Garantia de 90 dias gerado!')">📜 Certificado Garantia 90D</button>
    </div>
  </div>
</body>
</html>
""")

# Compile App 1
print("Compilando R.java de Resolve Técnico...")
run(f"aapt package -m -J {APP1_DIR}/src -M {APP1_DIR}/AndroidManifest.xml -S {APP1_DIR}/res -I {ANDROID_JAR}")

print("Compilando classes Java com javac...")
run(f"javac -source 8 -target 8 -cp {ANDROID_JAR}:{APP1_DIR}/src -d {APP1_DIR}/bin $(find {APP1_DIR}/src -name '*.java')")

print("Gerando classes.dex com d8...")
run(f"{D8} --min-api 26 --output {APP1_DIR}/dex $(find {APP1_DIR}/bin -name '*.class') --lib {ANDROID_JAR}")

print("Empacotando APK com aapt...")
run(f"aapt package -f -M {APP1_DIR}/AndroidManifest.xml -S {APP1_DIR}/res -A {APP1_DIR}/assets -I {ANDROID_JAR} -F {APP1_DIR}/unaligned.apk")

print("Adicionando classes.dex...")
run(f"cd {APP1_DIR}/dex && zip -u {APP1_DIR}/unaligned.apk classes.dex")

print("Executando zipalign...")
run(f"zipalign -f -p 4 {APP1_DIR}/unaligned.apk {APP1_DIR}/aligned.apk")

APK1_FINAL = f"{APKS_OUT}/ResolveTecnico_SamsungGalaxyTab_v2.5.apk"
print(f"Assinando APK final com apksigner em {APK1_FINAL}...")
run(f"java -jar {APKSIGNER_JAR} sign --ks {KEYSTORE} --ks-pass pass:{KEYSTORE_PASS} --key-pass pass:{KEYSTORE_PASS} --out {APK1_FINAL} {APP1_DIR}/aligned.apk")

print("Verificando assinatura do App 1...")
run(f"java -jar {APKSIGNER_JAR} verify --verbose {APK1_FINAL}")
shutil.copy(APK1_FINAL, f"{PUBLIC_DOWNLOADS}/ResolveTecnico_SamsungGalaxyTab_v2.5.apk")
print(f"Copiado para {PUBLIC_DOWNLOADS}/ResolveTecnico_SamsungGalaxyTab_v2.5.apk")


# ==============================================================================
# 2. APP CASA NOVA CORRETOR & GESTÃO (TABLET SAMSUNG GALAXY)
# ==============================================================================
print("\n" + "="*70)
print(">>> CONSTRUINDO APP 2: CASA NOVA CORRETOR (SAMSUNG GALAXY TAB)")
print("="*70)

APP2_DIR = "/tmp/app_casanova_corretor"
shutil.rmtree(APP2_DIR, ignore_errors=True)
os.makedirs(f"{APP2_DIR}/src/br/com/kytto/casanova/corretor", exist_ok=True)
os.makedirs(f"{APP2_DIR}/res/values", exist_ok=True)
os.makedirs(f"{APP2_DIR}/res/drawable", exist_ok=True)
os.makedirs(f"{APP2_DIR}/res/layout", exist_ok=True)
os.makedirs(f"{APP2_DIR}/assets/www", exist_ok=True)
os.makedirs(f"{APP2_DIR}/bin", exist_ok=True)
os.makedirs(f"{APP2_DIR}/dex", exist_ok=True)

create_icon(f"{APP2_DIR}/res/drawable/ic_launcher.png", (28, 37, 65, 255), "CASA NOVA", "CORRETOR")

# Manifest
with open(f"{APP2_DIR}/AndroidManifest.xml", "w") as f:
    f.write("""<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="br.com.kytto.casanova.corretor"
    android:versionCode="32000"
    android:versionName="3.2.0">

    <uses-sdk android:minSdkVersion="26" android:targetSdkVersion="34" />

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />
    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="29" />
    <uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />

    <uses-feature android:name="android.hardware.camera" android:required="false" />
    <uses-feature android:name="android.hardware.location.gps" android:required="false" />
    <uses-feature android:name="android.hardware.touchscreen" android:required="true" />
    <uses-feature android:name="android.hardware.screen.portrait" android:required="false" />
    <uses-feature android:name="android.hardware.screen.landscape" android:required="false" />

    <supports-screens
        android:smallScreens="true"
        android:normalScreens="true"
        android:largeScreens="true"
        android:xlargeScreens="true"
        android:anyDensity="true" />

    <application
        android:label="@string/app_name"
        android:icon="@drawable/ic_launcher"
        android:hardwareAccelerated="true"
        android:largeHeap="true"
        android:usesCleartextTraffic="true"
        android:requestLegacyExternalStorage="true"
        android:theme="@android:style/Theme.DeviceDefault.NoActionBar.Fullscreen">

        <activity
            android:name=".MainActivity"
            android:label="@string/app_name"
            android:configChanges="orientation|screenSize|keyboardHidden|screenLayout"
            android:windowSoftInputMode="adjustResize"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
""")

with open(f"{APP2_DIR}/res/values/strings.xml", "w") as f:
    f.write("""<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">Casa Nova Corretor</string>
</resources>
""")

# Java Code
with open(f"{APP2_DIR}/src/br/com/kytto/casanova/corretor/MainActivity.java", "w") as f:
    f.write("""package br.com.kytto.casanova.corretor;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.webkit.GeolocationPermissions;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ProgressBar;
import android.widget.Toast;

public class MainActivity extends Activity {
    public WebView mWebView;
    public ProgressBar mProgressBar;
    public ValueCallback<Uri[]> mFilePathCallback;
    public final static int FILECHOOSER_RESULTCODE = 201;
    public final static String PRD_URL = "https://casanova.kytto.com.br/painel";
    public final static String OFFLINE_URL = "file:///android_asset/www/index.html";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        FrameLayout rootLayout = new FrameLayout(this);
        rootLayout.setLayoutParams(new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));

        mWebView = new WebView(this);
        mWebView.setLayoutParams(new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        rootLayout.addView(mWebView);

        mProgressBar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        mProgressBar.setLayoutParams(new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT, 12));
        mProgressBar.setMax(100);
        rootLayout.addView(mProgressBar);

        setContentView(rootLayout);

        setupWebView();
        mWebView.loadUrl(PRD_URL);
    }

    private void setupWebView() {
        WebSettings settings = mWebView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setGeolocationEnabled(true);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setSupportZoom(true);
        settings.setBuiltInZoomControls(true);
        settings.setDisplayZoomControls(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.JELLY_BEAN_MR1) {
            settings.setMediaPlaybackRequiresUserGesture(false);
        }

        mWebView.setWebViewClient(new CorretorWebViewClient(this));
        mWebView.setWebChromeClient(new CorretorWebChromeClient(this));
    }

    public static class CorretorWebViewClient extends WebViewClient {
        private final MainActivity activity;

        public CorretorWebViewClient(MainActivity act) {
            this.activity = act;
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, String url) {
            if (url.startsWith("tel:") || url.startsWith("whatsapp:") || url.startsWith("geo:") || url.startsWith("mailto:")) {
                try {
                    Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                    activity.startActivity(intent);
                    return true;
                } catch (Exception e) {
                    Toast.makeText(activity, "Aplicativo correspondente não encontrado.", Toast.LENGTH_SHORT).show();
                    return true;
                }
            }
            return false;
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (request.isForMainFrame()) {
                Toast.makeText(activity, "Conectando ao catálogo de apresentação local...", Toast.LENGTH_LONG).show();
                view.loadUrl(OFFLINE_URL);
            }
        }
    }

    public static class CorretorWebChromeClient extends WebChromeClient {
        private final MainActivity activity;

        public CorretorWebChromeClient(MainActivity act) {
            this.activity = act;
        }

        @Override
        public void onProgressChanged(WebView view, int newProgress) {
            activity.mProgressBar.setProgress(newProgress);
            if (newProgress == 100) {
                activity.mProgressBar.setVisibility(View.GONE);
            } else {
                activity.mProgressBar.setVisibility(View.VISIBLE);
            }
        }

        @Override
        public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
            callback.invoke(origin, true, false);
        }

        @Override
        public boolean onShowFileChooser(WebView webView, ValueCallback<Uri[]> filePathCallback, FileChooserParams fileChooserParams) {
            if (activity.mFilePathCallback != null) {
                activity.mFilePathCallback.onReceiveValue(null);
            }
            activity.mFilePathCallback = filePathCallback;
            Intent intent = fileChooserParams.createIntent();
            try {
                activity.startActivityForResult(intent, FILECHOOSER_RESULTCODE);
            } catch (Exception e) {
                activity.mFilePathCallback = null;
                return false;
            }
            return true;
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == FILECHOOSER_RESULTCODE) {
            if (mFilePathCallback != null) {
                Uri[] results = null;
                if (resultCode == Activity.RESULT_OK && data != null) {
                    String dataString = data.getDataString();
                    if (dataString != null) {
                        results = new Uri[]{Uri.parse(dataString)};
                    }
                }
                mFilePathCallback.onReceiveValue(results);
                mFilePathCallback = null;
            }
        } else {
            super.onActivityResult(requestCode, resultCode, data);
        }
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if ((keyCode == KeyEvent.KEYCODE_BACK) && mWebView.canGoBack()) {
            mWebView.goBack();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }
}
""")

# Offline Web Assets for App 2
with open(f"{APP2_DIR}/assets/www/index.html", "w") as f:
    f.write("""<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Casa Nova Corretor · Tablet Samsung Galaxy</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
    body { background: #0b132b; color: #f8fafc; padding: 16px; }
    .header { background: #1c2541; border: 1px solid #3a506b; color: #fff; padding: 18px 24px; border-radius: 12px; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.2); }
    .header h1 { font-size: 22px; font-weight: 800; color: #48cae4; }
    .badge { background: #48cae4; color: #03045e; padding: 4px 10px; border-radius: 9999px; font-size: 12px; font-weight: 700; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 16px; margin-top: 16px; }
    .card { background: #1c2541; border: 1px solid #3a506b; border-radius: 12px; padding: 18px; }
    .card-title { font-size: 16px; font-weight: 700; color: #90e0ef; margin-bottom: 8px; display: flex; justify-content: space-between; }
    .card-p { font-size: 13px; color: #cbd5e1; line-height: 1.5; margin-bottom: 12px; }
    .btn { background: #0077b6; color: #fff; border: none; padding: 10px 16px; border-radius: 8px; font-weight: 700; font-size: 13px; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; }
    .btn-green { background: #059669; }
    .btn-cyan { background: #0096c7; }
    .status-badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 700; }
    .st-disponivel { background: #d1fae5; color: #065f46; }
    .st-sla { background: #fee2e2; color: #991b1b; }
    .toolbar { margin-top: 20px; display: flex; gap: 10px; flex-wrap: wrap; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>🏠 Casa Nova Imóveis · Painel do Corretor</h1>
      <p style="font-size: 13px; opacity: 0.9;">Apresentação Showroom, Roleta de Leads e Financiamento · Tablet Samsung Galaxy</p>
    </div>
    <span class="badge">Plantão Vendas · Online</span>
  </div>

  <div class="toolbar">
    <button class="btn btn-green" onclick="window.location.href='https://casanova.kytto.com.br/painel'">🌐 Abrir Painel Oficial em Produção</button>
    <button class="btn btn-cyan" onclick="window.location.href='https://casanova.kytto.com.br/plataforma/roleta-leads'">🎯 Roleta de Leads (SLA 15m)</button>
    <button class="btn" onclick="alert('Calculadora de Financiamento Caixa: Simulação de parcelas e entrada com tabela SAC/Price calculada na hora.')">🧮 Simular Financiamento Caixa</button>
  </div>

  <div class="grid">
    <div class="card">
      <div class="card-title">
        <span>Residencial Tarumã · Casa Alto Padrão</span>
        <span class="status-badge st-disponivel">À Venda</span>
      </div>
      <p class="card-p">
        <strong>Valor:</strong> R$ 850.000,00<br>
        <strong>Localização:</strong> Rua 19-A, nº 450 · Residencial Tarumã<br>
        <strong>Destaques:</strong> 3 Suítes, Espaço Gourmet com Piscina aquecida, Garagem 3 carros, 245 m².
      </p>
      <button class="btn" onclick="alert('Apresentação de Showroom em tela cheia iniciada para o cliente!')">Apresentar ao Cliente (Showroom)</button>
    </div>

    <div class="card">
      <div class="card-title">
        <span>Lead Balcão · ZAP Imóveis</span>
        <span class="status-badge st-sla">SLA: 12 min restantes</span>
      </div>
      <p class="card-p">
        <strong>Interessado:</strong> Fernando Henrique Santos<br>
        <strong>Telefone:</strong> (65) 99901-2244<br>
        <strong>Imóvel:</strong> Sobrado Moderno Jardim Europa · Ref CS1042
      </p>
      <button class="btn btn-green" onclick="window.location.href='https://wa.me/5565999012244?text=Olá%20Fernando,%20sou%20corretor%20da%20Casa%20Nova%20Imóveis!'">📲 Chamar no WhatsApp</button>
    </div>
  </div>
</body>
</html>
""")

# Compile App 2
print("Compilando R.java de Casa Nova Corretor...")
run(f"aapt package -m -J {APP2_DIR}/src -M {APP2_DIR}/AndroidManifest.xml -S {APP2_DIR}/res -I {ANDROID_JAR}")

print("Compilando classes Java com javac...")
run(f"javac -source 8 -target 8 -cp {ANDROID_JAR}:{APP2_DIR}/src -d {APP2_DIR}/bin $(find {APP2_DIR}/src -name '*.java')")

print("Gerando classes.dex com d8...")
run(f"{D8} --min-api 26 --output {APP2_DIR}/dex $(find {APP2_DIR}/bin -name '*.class') --lib {ANDROID_JAR}")

print("Empacotando APK com aapt...")
run(f"aapt package -f -M {APP2_DIR}/AndroidManifest.xml -S {APP2_DIR}/res -A {APP2_DIR}/assets -I {ANDROID_JAR} -F {APP2_DIR}/unaligned.apk")

print("Adicionando classes.dex...")
run(f"cd {APP2_DIR}/dex && zip -u {APP2_DIR}/unaligned.apk classes.dex")

print("Executando zipalign...")
run(f"zipalign -f -p 4 {APP2_DIR}/unaligned.apk {APP2_DIR}/aligned.apk")

APK2_FINAL = f"{APKS_OUT}/CasaNovaCorretor_SamsungGalaxyTab_v3.2.apk"
print(f"Assinando APK final com apksigner em {APK2_FINAL}...")
run(f"java -jar {APKSIGNER_JAR} sign --ks {KEYSTORE} --ks-pass pass:{KEYSTORE_PASS} --key-pass pass:{KEYSTORE_PASS} --out {APK2_FINAL} {APP2_DIR}/aligned.apk")

print("Verificando assinatura do App 2...")
run(f"java -jar {APKSIGNER_JAR} verify --verbose {APK2_FINAL}")
shutil.copy(APK2_FINAL, f"{PUBLIC_DOWNLOADS}/CasaNovaCorretor_SamsungGalaxyTab_v3.2.apk")
print(f"Copiado para {PUBLIC_DOWNLOADS}/CasaNovaCorretor_SamsungGalaxyTab_v3.2.apk")

print("\n" + "="*70)
print(">>> CONSTRUÇÃO DOS DOIS APKS CONCLUÍDA COM 100% DE SUCESSO!")
print("="*70)
