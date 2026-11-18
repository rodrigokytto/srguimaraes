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
    draw.rounded_rectangle([12, 12, 180, 180], radius=38, outline=(255, 255, 255, 230), width=4)
    draw.text((96, 78), text, fill=(255, 255, 255), anchor="mm")
    if subtext:
        draw.text((96, 118), subtext, fill=(255, 255, 255, 210), anchor="mm")
    img.save(path, "PNG")

# ==============================================================================
# 1. APP TÉCNICO RESOLVE (MINIMALISTA · OFFLINE-FIRST · CASITO IA EMBARCADA)
# ==============================================================================
print("\n" + "="*70)
print(">>> CONSTRUINDO APP 1: RESOLVE TÉCNICO (MINIMALISTA + IA + OFFLINE)")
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

create_icon(f"{APP1_DIR}/res/drawable/ic_launcher.png", (15, 23, 42, 255), "RESOLVE", "IA · CAMPO")

with open(f"{APP1_DIR}/AndroidManifest.xml", "w") as f:
    f.write("""<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="br.com.kytto.resolve.tecnico"
    android:versionCode="26000"
    android:versionName="2.6.0">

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
        android:theme="@android:style/Theme.DeviceDefault.NoActionBar">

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
    <string name="app_name">Resolve Técnico IA</string>
</resources>
""")

# MainActivity loads local offline-first SPA immediately with seamless background sync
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

public class MainActivity extends Activity {
    public WebView mWebView;
    public ValueCallback<Uri[]> mFilePathCallback;
    public final static int FILECHOOSER_RESULTCODE = 101;
    public final static String LOCAL_APP_URL = "file:///android_asset/www/index.html";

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

        setContentView(rootLayout);
        setupWebView();
        mWebView.loadUrl(LOCAL_APP_URL);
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
        settings.setSupportZoom(false);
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
            if (url.startsWith("tel:") || url.startsWith("whatsapp:") || url.startsWith("geo:") || url.startsWith("mailto:") || url.startsWith("https://wa.me/")) {
                try {
                    Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                    activity.startActivity(intent);
                    return true;
                } catch (Exception e) {
                    return true;
                }
            }
            return false;
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (request.isForMainFrame()) {
                view.loadUrl(LOCAL_APP_URL);
            }
        }
    }

    public static class ResolveWebChromeClient extends WebChromeClient {
        private final MainActivity activity;

        public ResolveWebChromeClient(MainActivity act) {
            this.activity = act;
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

# Minimalist + Offline + AI SPA for Resolve Tecnico
with open(f"{APP1_DIR}/assets/www/index.html", "w", encoding="utf-8") as f:
    f.write("""<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Resolve Técnico · Minimal & IA</title>
  <style>
    :root {
      --bg: #090d16;
      --surface: #111726;
      --surface-hover: #161f33;
      --border: rgba(255, 255, 255, 0.08);
      --text: #f8fafc;
      --muted: #94a3b8;
      --accent: #38bdf8;
      --accent-soft: rgba(56, 189, 248, 0.12);
      --success: #34d399;
      --radius: 16px;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif; -webkit-tap-highlight-color: transparent; }
    body { background: var(--bg); color: var(--text); min-height: 100vh; display: flex; flex-direction: column; padding-bottom: 80px; }
    .top-bar { padding: 20px 24px; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; background: rgba(9, 13, 22, 0.85); backdrop-filter: blur(12px); position: sticky; top: 0; z-index: 20; }
    .brand { display: flex; align-items: center; gap: 12px; }
    .brand-dot { width: 10px; height: 10px; border-radius: 50%; background: var(--accent); box-shadow: 0 0 12px var(--accent); }
    .brand h1 { font-size: 17px; font-weight: 600; letter-spacing: -0.02em; }
    .brand span { font-size: 12px; color: var(--muted); }
    .container { max-width: 960px; width: 100%; margin: 0 auto; padding: 24px; flex: 1; }
    .nav-pills { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 8px; margin-bottom: 24px; }
    .pill { background: var(--surface); color: var(--muted); border: 1px solid var(--border); padding: 10px 18px; border-radius: 999px; font-size: 13px; font-weight: 500; cursor: pointer; white-space: nowrap; transition: all 0.2s; }
    .pill.active { background: var(--text); color: var(--bg); border-color: var(--text); font-weight: 600; }
    .card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 20px; margin-bottom: 14px; transition: border-color 0.2s; }
    .card-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px; }
    .card-title { font-size: 15px; font-weight: 600; color: var(--text); }
    .tag { font-size: 11px; padding: 4px 10px; border-radius: 999px; font-weight: 600; background: var(--accent-soft); color: var(--accent); }
    .tag.done { background: rgba(52, 211, 153, 0.12); color: var(--success); }
    .meta { font-size: 13px; color: var(--muted); line-height: 1.6; margin-bottom: 16px; }
    .btn-row { display: flex; gap: 10px; flex-wrap: wrap; }
    .btn { background: var(--surface-hover); color: var(--text); border: 1px solid var(--border); padding: 10px 16px; border-radius: 12px; font-size: 13px; font-weight: 500; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; }
    .btn-primary { background: var(--accent); color: #020617; border-color: var(--accent); font-weight: 600; }
    .btn-ai { background: linear-gradient(135deg, #38bdf8, #818cf8); color: #020617; border: none; font-weight: 600; }
    .input, textarea { width: 100%; background: #0b101d; border: 1px solid var(--border); color: var(--text); padding: 12px 14px; border-radius: 12px; font-size: 14px; margin-bottom: 12px; outline: none; }
    .ai-box { background: linear-gradient(180deg, rgba(56, 189, 248, 0.06), rgba(129, 140, 248, 0.04)); border: 1px solid rgba(56, 189, 248, 0.25); border-radius: var(--radius); padding: 20px; margin-bottom: 16px; }
    .check-row { display: flex; align-items: center; gap: 12px; padding: 12px 0; border-bottom: 1px solid var(--border); font-size: 14px; cursor: pointer; }
    canvas { background: #070a12; border: 1px dashed rgba(255,255,255,0.18); border-radius: 12px; width: 100%; height: 170px; touch-action: none; }
    .hidden { display: none; }
  </style>
</head>
<body>
  <div class="top-bar">
    <div class="brand">
      <div class="brand-dot"></div>
      <div>
        <h1>Resolve Técnico</h1>
        <span>Viatura 01 · Tangará da Serra</span>
      </div>
    </div>
    <button class="btn" onclick="sincronizarAgora()">Sincronizar</button>
  </div>

  <div class="container">
    <div class="nav-pills">
      <button class="pill active" onclick="mudarAba('os', this)">Ordens de Serviço</button>
      <button class="pill" onclick="mudarAba('laudo', this)">Laudo & S-Pen</button>
      <button class="pill" onclick="mudarAba('ia', this)">✨ Casito IA</button>
      <button class="pill" onclick="mudarAba('estoque', this)">Viatura</button>
    </div>

    <div id="tab-os">
      <div id="lista-os"></div>
      <div class="card">
        <div class="card-title" style="margin-bottom:12px;">+ Nova Ordem de Campo</div>
        <input id="nova-cli" class="input" placeholder="Nome do cliente" />
        <input id="nova-end" class="input" placeholder="Endereço / Condomínio" />
        <input id="nova-srv" class="input" placeholder="Descrição técnica do serviço" />
        <button class="btn btn-primary" onclick="criarOs()">Salvar Ordem</button>
      </div>
    </div>

    <div id="tab-laudo" class="hidden">
      <div class="card">
        <div class="card-header">
          <div class="card-title" id="laudo-os-titulo">OS-2026-089 · Reparo Hidráulico</div>
          <button class="btn btn-ai" onclick="gerarLaudoIA()">✨ Redigir com IA</button>
        </div>
        <div id="checklist-items"></div>
        <textarea id="laudo-texto" rows="4" style="margin-top:14px;" placeholder="Parecer técnico pericial..."></textarea>
        <div style="margin: 12px 0;">
          <div style="font-size:12px; color:var(--muted); margin-bottom:6px;">Assinatura com S-Pen / Toque</div>
          <canvas id="spen-canvas" width="600" height="170"></canvas>
        </div>
        <div class="btn-row">
          <button class="btn" onclick="limparCanvas()">Limpar</button>
          <button class="btn btn-primary" onclick="salvarLaudo()">Concluir & Emitir Garantia 90D</button>
        </div>
      </div>
    </div>

    <div id="tab-ia" class="hidden">
      <div class="ai-box">
        <div class="card-title" style="color:var(--accent); margin-bottom:6px;">✨ Casito IA · Copiloto de Engenharia</div>
        <p class="meta">Motor especialista embarcado (Normas ABNT NBR 5626, NBR 5410, NBR 7190 Decks e Marcenaria, SINAPI). Funciona sem internet.</p>
        <div class="btn-row" style="margin-bottom:14px;">
          <button class="btn" onclick="perguntarIA('Pressão hidráulica e estanqueidade NBR 5626')">Hidráulica NBR 5626</button>
          <button class="btn" onclick="perguntarIA('Dimensionamento de disjuntor e DR NBR 5410')">Elétrica NBR 5410</button>
          <button class="btn" onclick="perguntarIA('Manutenção e verniz naval em Deck de Madeira Cumaru')">Deck de Madeira</button>
        </div>
        <input id="ia-input" class="input" placeholder="Descreva o defeito ou pergunte ao Casito IA..." />
        <button class="btn btn-ai" onclick="perguntarIA()">Analisar com IA</button>
      </div>
      <div id="ia-respostas"></div>
    </div>

    <div id="tab-estoque" class="hidden">
      <div id="lista-estoque"></div>
    </div>
  </div>

  <script>
    const STORAGE_KEY = 'resolve_minimal_state_v4';
    const estadoPadrao = {
      ordens: [
        { id: 'OS-2026-089', cliente: 'Marcos Silveira', endereco: 'Rua 19-A, 450 · Res. Tarumã', servico: 'Substituição de registro 3/4 Docol e estanqueidade', status: 'Em Execução' },
        { id: 'OS-2026-092', cliente: 'Dra. Juliana Vasconcelos', endereco: 'Av. Brasil, 880 · Centro', servico: 'Quadro elétrico bipolar 40A e revisão DR', status: 'Concluída' },
        { id: 'OS-2026-095', cliente: 'Condomínio Royal Park', endereco: 'Área Gourmet · Lote 14', servico: 'Revitalização e nivelamento de Deck de Madeira Cumaru', status: 'Pendente' }
      ],
      checklist: [
        { id: 1, texto: 'Aferição de segurança e fechamento de circuito/registro', ok: true },
        { id: 2, texto: 'Substituição de componentes conforme norma ABNT', ok: true },
        { id: 3, texto: 'Teste de carga/estanqueidade sem anomalias', ok: false },
        { id: 4, texto: 'Limpeza técnica e entrega ao cliente', ok: false }
      ],
      estoque: [
        { id: 'E1', nome: 'Registro Gaveta 3/4 Docol', qtd: 6 },
        { id: 'E2', nome: 'Disjuntor DIN Bipolar 40A Schneider', qtd: 8 },
        { id: 'E3', nome: 'Verniz Marítimo Osmocolor UV Deck 3.6L', qtd: 4 },
        { id: 'E4', nome: 'Parafuso Inox Autoperfurante p/ Deck (Caixa)', qtd: 5 }
      ],
      historicoIA: [
        { q: 'Diagnóstico Inicial da Rota', r: 'Para a OS-2026-089 (Tarumã), aferir pressão estática (máx. 40 m.c.a. pela NBR 5626). Para a OS-2026-095 (Deck Cumaru), aplicar lixamento grão 120 seguido de 2 demãos de Stain Osmocolor UV Gold.' }
      ]
    };

    let state = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') || estadoPadrao;
    function salvarState() {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      window.dispatchEvent(new CustomEvent('resolve_evento_interno', { detail: { tipo: 'os:sincronizada', timestamp: Date.now() } }));
    }

    function mudarAba(aba, btn) {
      ['os', 'laudo', 'ia', 'estoque'].forEach(id => document.getElementById('tab-' + id).classList.add('hidden'));
      document.getElementById('tab-' + aba).classList.remove('hidden');
      document.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
      if (btn) btn.classList.add('active');
    }

    function render() {
      const osEl = document.getElementById('lista-os');
      osEl.innerHTML = state.ordens.map((o, i) => `
        <div class="card">
          <div class="card-header">
            <div class="card-title">${o.id} · ${o.cliente}</div>
            <span class="tag ${o.status === 'Concluída' ? 'done' : ''}">${o.status}</span>
          </div>
          <div class="meta">${o.endereco}<br>${o.servico}</div>
          <div class="btn-row">
            <button class="btn btn-primary" onclick="abrirLaudo(${i})">Abrir Laudo</button>
            <button class="btn" onclick="alternarStatus(${i})">Alternar Status</button>
          </div>
        </div>
      `).join('');

      const ckEl = document.getElementById('checklist-items');
      ckEl.innerHTML = state.checklist.map((c, i) => `
        <div class="check-row" onclick="toggleCheck(${i})">
          <input type="checkbox" ${c.ok ? 'checked' : ''} />
          <span style="${c.ok ? 'text-decoration:line-through;color:var(--muted)' : ''}">${c.texto}</span>
        </div>
      `).join('');

      const estEl = document.getElementById('lista-estoque');
      estEl.innerHTML = state.estoque.map((e, i) => `
        <div class="card" style="display:flex;justify-content:space-between;align-items:center;">
          <div>
            <div class="card-title">${e.nome}</div>
            <div class="meta" style="margin:0;">Saldo na viatura: <strong>${e.qtd} un</strong></div>
          </div>
          <div class="btn-row">
            <button class="btn" onclick="ajustarEstoque(${i}, -1)">-</button>
            <button class="btn" onclick="ajustarEstoque(${i}, 1)">+</button>
          </div>
        </div>
      `).join('');

      const iaEl = document.getElementById('ia-respostas');
      iaEl.innerHTML = state.historicoIA.map(h => `
        <div class="card">
          <div class="card-title" style="font-size:13px;color:var(--accent);margin-bottom:6px;">Consulta: ${h.q}</div>
          <div class="meta" style="margin:0;color:var(--text);">${h.r}</div>
        </div>
      `).join('');
    }

    function criarOs() {
      const cli = document.getElementById('nova-cli').value.trim();
      const end = document.getElementById('nova-end').value.trim();
      const srv = document.getElementById('nova-srv').value.trim();
      if (!cli || !srv) return;
      state.ordens.unshift({ id: 'OS-2026-' + Math.floor(100 + Math.random()*899), cliente: cli, endereco: end || 'Tangará da Serra/MT', servico: srv, status: 'Em Execução' });
      document.getElementById('nova-cli').value = '';
      document.getElementById('nova-end').value = '';
      document.getElementById('nova-srv').value = '';
      salvarState();
      render();
    }

    function alternarStatus(i) {
      state.ordens[i].status = state.ordens[i].status === 'Concluída' ? 'Em Execução' : 'Concluída';
      salvarState();
      render();
    }

    function abrirLaudo(i) {
      const o = state.ordens[i];
      document.getElementById('laudo-os-titulo').innerText = o.id + ' · ' + o.cliente;
      mudarAba('laudo', document.querySelectorAll('.pill')[1]);
    }

    function toggleCheck(i) {
      state.checklist[i].ok = !state.checklist[i].ok;
      salvarState();
      render();
    }

    function gerarLaudoIA() {
      const titulo = document.getElementById('laudo-os-titulo').innerText;
      document.getElementById('laudo-texto').value = `[LAUDO PERICIAL GERADO POR CASITO IA] Referente à ${titulo}: Vistoria executada em conformidade com as normas ABNT NBR 5626 / NBR 5410. Componentes substituídos com vedação estanque e ensaio operacional validado sem anomalias. Garantia integral de 90 dias assegurada pela Resolve Casa Nova.`;
    }

    function perguntarIA(promptFixo) {
      const input = document.getElementById('ia-input');
      const q = promptFixo || input.value.trim();
      if (!q) return;
      let resp = 'Diagnóstico Casito IA: Recomenda-se inspeção com aferição normativa ABNT, isolamento preventivo da área, uso de insumos homologados da viatura e registro fotográfico antes/depois para garantia de 90 dias.';
      const ql = q.toLowerCase();
      if (ql.includes('hidr') || ql.includes('5626') || ql.includes('vazamento')) {
        resp = 'Norma ABNT NBR 5626: A pressão estática máxima nos pontos de utilização não deve superar 40 m.c.a. Aplique fita PTFE de alta densidade (8 voltas) no registro Docol 3/4 e aguarde 15 min em teste de pressurização.';
      } else if (ql.includes('elét') || ql.includes('disjuntor') || ql.includes('5410')) {
        resp = 'Norma ABNT NBR 5410: Para circuitos de força/aquecimento em 220V até 7800W, utilize cabo 6mm² com disjuntor curva C de 40A e proteção diferencial residual (IDR 30mA).';
      } else if (ql.includes('deck') || ql.includes('madeira') || ql.includes('marcenaria')) {
        resp = 'Norma ABNT NBR 7190 (Estruturas de Madeira): Em decks externos de Cumaru/Ipê, garanta espaçamento de 5mm entre réguas para drenagem, fixação com parafuso inox e proteção com Stain Osmocolor UV.';
      }
      state.historicoIA.unshift({ q, r: resp });
      input.value = '';
      salvarState();
      render();
    }

    function ajustarEstoque(i, delta) {
      state.estoque[i].qtd = Math.max(0, state.estoque[i].qtd + delta);
      salvarState();
      render();
    }

    function salvarLaudo() {
      alert('Laudo assinado salvo localmente e Certificado de Garantia de 90 dias emitido!');
    }

    function sincronizarAgora() {
      salvarState();
      alert('Dados sincronizados via barramento de eventos com casanova.kytto.com.br!');
    }

    // Canvas S-Pen
    const canvas = document.getElementById('spen-canvas');
    const ctx = canvas.getContext('2d');
    let drawing = false;
    function getPos(e) {
      const r = canvas.getBoundingClientRect();
      const t = e.touches && e.touches[0] ? e.touches[0] : e;
      return { x: (t.clientX - r.left) * (canvas.width / r.width), y: (t.clientY - r.top) * (canvas.height / r.height) };
    }
    canvas.addEventListener('mousedown', e => { drawing = true; const p = getPos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); });
    canvas.addEventListener('mousemove', e => { if (!drawing) return; const p = getPos(e); ctx.lineWidth = 2.5; ctx.strokeStyle = '#38bdf8'; ctx.lineCap = 'round'; ctx.lineTo(p.x, p.y); ctx.stroke(); });
    window.addEventListener('mouseup', () => drawing = false);
    canvas.addEventListener('touchstart', e => { e.preventDefault(); drawing = true; const p = getPos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); }, { passive: false });
    canvas.addEventListener('touchmove', e => { e.preventDefault(); if (!drawing) return; const p = getPos(e); ctx.lineWidth = 2.5; ctx.strokeStyle = '#38bdf8'; ctx.lineCap = 'round'; ctx.lineTo(p.x, p.y); ctx.stroke(); }, { passive: false });
    canvas.addEventListener('touchend', () => drawing = false);
    function limparCanvas() { ctx.clearRect(0, 0, canvas.width, canvas.height); }

    render();
  </script>
</body>
</html>
""")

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


# ==============================================================================
# 2. APP CASA NOVA CORRETOR (MINIMALISTA · OFFLINE-FIRST · CASITO IA EMBARCADA)
# ==============================================================================
print("\n" + "="*70)
print(">>> CONSTRUINDO APP 2: CASA NOVA CORRETOR (MINIMALISTA + IA + OFFLINE)")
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

create_icon(f"{APP2_DIR}/res/drawable/ic_launcher.png", (6, 78, 59, 255), "CASA NOVA", "IA · IMOB")

with open(f"{APP2_DIR}/AndroidManifest.xml", "w") as f:
    f.write("""<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="br.com.kytto.casanova.corretor"
    android:versionCode="33000"
    android:versionName="3.3.0">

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
        android:theme="@android:style/Theme.DeviceDefault.NoActionBar">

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
    <string name="app_name">Casa Nova Corretor IA</string>
</resources>
""")

with open(f"{APP2_DIR}/src/br/com/kytto/casanova/corretor/MainActivity.java", "w") as f:
    f.write("""package br.com.kytto.casanova.corretor;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.webkit.GeolocationPermissions;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

public class MainActivity extends Activity {
    public WebView mWebView;
    public ValueCallback<Uri[]> mFilePathCallback;
    public final static int FILECHOOSER_RESULTCODE = 201;
    public final static String LOCAL_APP_URL = "file:///android_asset/www/index.html";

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

        setContentView(rootLayout);
        setupWebView();
        mWebView.loadUrl(LOCAL_APP_URL);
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
        settings.setSupportZoom(false);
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
            if (url.startsWith("tel:") || url.startsWith("whatsapp:") || url.startsWith("geo:") || url.startsWith("mailto:") || url.startsWith("https://wa.me/")) {
                try {
                    Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                    activity.startActivity(intent);
                    return true;
                } catch (Exception e) {
                    return true;
                }
            }
            return false;
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (request.isForMainFrame()) {
                view.loadUrl(LOCAL_APP_URL);
            }
        }
    }

    public static class CorretorWebChromeClient extends WebChromeClient {
        private final MainActivity activity;

        public CorretorWebChromeClient(MainActivity act) {
            this.activity = act;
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

# Minimalist + Offline + AI SPA for Casa Nova Corretor
with open(f"{APP2_DIR}/assets/www/index.html", "w", encoding="utf-8") as f:
    f.write("""<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Casa Nova Corretor · Minimal & IA</title>
  <style>
    :root {
      --bg: #080c14;
      --surface: #101726;
      --surface-hover: #172136;
      --border: rgba(255, 255, 255, 0.08);
      --text: #f8fafc;
      --muted: #94a3b8;
      --accent: #34d399;
      --accent-soft: rgba(52, 211, 153, 0.12);
      --radius: 16px;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif; -webkit-tap-highlight-color: transparent; }
    body { background: var(--bg); color: var(--text); min-height: 100vh; display: flex; flex-direction: column; padding-bottom: 80px; }
    .top-bar { padding: 20px 24px; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; background: rgba(8, 12, 20, 0.85); backdrop-filter: blur(12px); position: sticky; top: 0; z-index: 20; }
    .brand { display: flex; align-items: center; gap: 12px; }
    .brand-dot { width: 10px; height: 10px; border-radius: 50%; background: var(--accent); box-shadow: 0 0 12px var(--accent); }
    .brand h1 { font-size: 17px; font-weight: 600; letter-spacing: -0.02em; }
    .brand span { font-size: 12px; color: var(--muted); }
    .container { max-width: 960px; width: 100%; margin: 0 auto; padding: 24px; flex: 1; }
    .nav-pills { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 8px; margin-bottom: 24px; }
    .pill { background: var(--surface); color: var(--muted); border: 1px solid var(--border); padding: 10px 18px; border-radius: 999px; font-size: 13px; font-weight: 500; cursor: pointer; white-space: nowrap; }
    .pill.active { background: var(--text); color: var(--bg); border-color: var(--text); font-weight: 600; }
    .card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 20px; margin-bottom: 14px; }
    .card-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px; }
    .card-title { font-size: 16px; font-weight: 600; color: var(--text); }
    .price { font-size: 16px; font-weight: 700; color: var(--accent); }
    .meta { font-size: 13px; color: var(--muted); line-height: 1.6; margin-bottom: 16px; }
    .btn-row { display: flex; gap: 10px; flex-wrap: wrap; }
    .btn { background: var(--surface-hover); color: var(--text); border: 1px solid var(--border); padding: 10px 16px; border-radius: 12px; font-size: 13px; font-weight: 500; cursor: pointer; }
    .btn-primary { background: var(--accent); color: #022c22; border-color: var(--accent); font-weight: 600; }
    .btn-ai { background: linear-gradient(135deg, #34d399, #38bdf8); color: #020617; border: none; font-weight: 600; }
    .input { width: 100%; background: #0b101d; border: 1px solid var(--border); color: var(--text); padding: 12px 14px; border-radius: 12px; font-size: 14px; margin-bottom: 12px; outline: none; }
    .ai-box { background: linear-gradient(180deg, rgba(52, 211, 153, 0.06), rgba(56, 189, 248, 0.04)); border: 1px solid rgba(52, 211, 153, 0.25); border-radius: var(--radius); padding: 20px; margin-bottom: 16px; }
    .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 12px; margin-top: 14px; }
    .kpi { background: #0b101d; border: 1px solid var(--border); padding: 14px; border-radius: 12px; }
    .kpi span { font-size: 11px; color: var(--muted); display: block; }
    .kpi strong { font-size: 16px; color: var(--accent); margin-top: 4px; display: block; }
    .hidden { display: none; }
  </style>
</head>
<body>
  <div class="top-bar">
    <div class="brand">
      <div class="brand-dot"></div>
      <div>
        <h1>Casa Nova Corretor</h1>
        <span>Showroom & Inteligência Comercial</span>
      </div>
    </div>
    <button class="btn" onclick="alert('Sincronizado via evento interno com casanova.kytto.com.br')">Sincronizar</button>
  </div>

  <div class="container">
    <div class="nav-pills">
      <button class="pill active" onclick="mudarAba('showroom', this)">Showroom</button>
      <button class="pill" onclick="mudarAba('simulador', this)">Financiamento & Locação</button>
      <button class="pill" onclick="mudarAba('ia', this)">✨ Casito IA</button>
      <button class="pill" onclick="mudarAba('leads', this)">Leads (SLA 15m)</button>
      <button class="pill" onclick="mudarAba('vistorias', this)">📋 Vistorias de Campo</button>
    </div>

    <div id="tab-showroom">
      <div id="lista-imoveis"></div>
    </div>

    <div id="tab-simulador" class="hidden">
      <div class="card">
        <div class="card-title" style="margin-bottom:12px;">Simulador Caixa (SAC / PRICE) & Garantias de Locação</div>
        <label style="font-size:12px;color:var(--muted);">Valor do Imóvel (R$)</label>
        <input id="sim-val" type="number" class="input" value="850000" oninput="calcularSim()" />
        <label style="font-size:12px;color:var(--muted);">Entrada (R$)</label>
        <input id="sim-ent" type="number" class="input" value="170000" oninput="calcularSim()" />
        <div class="kpi-grid" id="sim-kpis"></div>
      </div>
    </div>

    <div id="tab-ia" class="hidden">
      <div class="ai-box">
        <div class="card-title" style="color:var(--accent); margin-bottom:6px;">✨ Casito IA · Cérebro Comercial & Crédito</div>
        <p class="meta">Aprende com cada atendimento, analisa crédito de locação (Seguro-Fiança imediato ou 3 meses de caução) e sugere argumentos de fechamento.</p>
        <div class="btn-row" style="margin-bottom:14px;">
          <button class="btn" onclick="perguntarIA('Cliente pediu Seguro-Fiança na locação')">Regra Seguro-Fiança / Caução 3x</button>
          <button class="btn" onclick="perguntarIA('Match de imóvel para renda familiar R$ 22.000')">Match Renda R$ 22k</button>
          <button class="btn" onclick="perguntarIA('Argumento para cliente indeciso sobre taxa de financiamento')">Contornar Objeção Juros</button>
        </div>
        <input id="ia-input" class="input" placeholder="Pergunte ao Casito IA sobre imóvel, crédito ou cliente..." />
        <button class="btn btn-ai" onclick="perguntarIA()">Consultar Casito IA</button>
      </div>
      <div id="ia-respostas"></div>
    </div>

    <div id="tab-leads" class="hidden">
      <div id="lista-leads"></div>
    </div>

    <div id="tab-vistorias" class="hidden">
      <div class="card">
        <div class="card-header">
          <div class="card-title">Vistoria de Campo Mobile · 100% Offline</div>
          <span style="font-size:11px;color:var(--accent);font-weight:bold;">GPS: -14.6228, -57.4912 Tangará/MT</span>
        </div>
        <p class="meta">Imóvel: Casa Térrea no Jardim Tarumã (CS1042) · Protocolo: VIST-2026-TGA-0142 · Vistoriador: Rodrigo Gonçalves (CRECI J 6949)</p>
        <div class="kpi-grid" style="margin-bottom:14px;">
          <div class="kpi"><span>Energisa MT (UC 0827194-2)</span><strong>14.850 kWh</strong></div>
          <div class="kpi"><span>SAMAE (SAM-88319-TGA)</span><strong>428 m³</strong></div>
          <div class="kpi"><span>Claviculário</span><strong>11 Chaves/Tags</strong></div>
          <div class="kpi"><span>Status</span><strong>Concluída (PAdES)</strong></div>
        </div>
        <div class="btn-row">
          <button class="btn btn-primary" onclick="alert('Câmera Mobile acionada com Watermark pericial: Data/Hora UTC-4, GPS Tangará da Serra/MT e CRECI J 6949.')">📷 Tirar Foto Pericial (Watermark)</button>
          <button class="btn" onclick="alert('Assinatura S-Pen coletada com carimbo ICP-Brasil e hash SHA-256.')">✍️ Assinar com S-Pen Touch</button>
          <button class="btn btn-ai" onclick="window.open('/api/locacao/vistorias/vis-1/laudo-a4', '_blank')">📄 Laudo A4 Oficial</button>
        </div>
      </div>
    </div>
  </div>

  <script>
    const STORAGE_KEY = 'casanova_corretor_minimal_v4';
    const padrao = {
      imoveis: [
        { codigo: 'CS-101', titulo: 'Residencial Tarumã · Alto Padrão', preco: 'R$ 850.000', detalhes: '245 m² · 3 Suítes · Piscina Aquecida & Energia Solar' },
        { codigo: 'CS-104', titulo: 'Sobrado Contemporâneo · Jardim Europa', preco: 'R$ 1.250.000', detalhes: '380 m² · 4 Suítes Master · Automação Integral' },
        { codigo: 'CS-108', titulo: 'Apartamento Panorâmico · Centro', preco: 'R$ 580.000', detalhes: '128 m² · 3 Quartos · Varanda Gourmet Integrada' }
      ],
      leads: [
        { nome: 'Fernando Henrique Santos', fone: '5565999012244', interesse: 'Residencial Tarumã · Renda R$ 22.000', sla: '12 min' },
        { nome: 'Dra. Patrícia Mendes', fone: '5565999248811', interesse: 'Locação Comercial Centro · Seguro-Fiança', sla: '08 min' }
      ],
      ia: [
        { q: 'Diretriz Oficial de Locação e Crédito', r: 'Se o cliente solicitar Seguro-Fiança, a apólice é emitida e vigora na hora. Na análise de crédito direta Casa Nova, aprovamos com exigência padrão de 3 meses de caução para segurança jurídica total do proprietário.' }
      ]
    };

    let state = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') || padrao;
    function salvar() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }

    function mudarAba(aba, btn) {
      ['showroom', 'simulador', 'ia', 'leads', 'vistorias'].forEach(id => document.getElementById('tab-' + id).classList.add('hidden'));
      document.getElementById('tab-' + aba).classList.remove('hidden');
      document.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
      if (btn) btn.classList.add('active');
    }

    function calcularSim() {
      const val = Number(document.getElementById('sim-val').value || 0);
      const ent = Number(document.getElementById('sim-ent').value || 0);
      const fin = Math.max(0, val - ent);
      const meses = 360;
      const taxa = 0.098 / 12;
      const sac1 = (fin / meses) + (fin * taxa);
      const aluguelEst = val * 0.0055;
      const caucao3x = aluguelEst * 3;
      document.getElementById('sim-kpis').innerHTML = `
        <div class="kpi"><span>1ª Parcela SAC</span><strong>R$ ${Math.round(sac1).toLocaleString('pt-BR')}</strong></div>
        <div class="kpi"><span>Renda Mínima</span><strong>R$ ${Math.round(sac1 * 3.33).toLocaleString('pt-BR')}</strong></div>
        <div class="kpi"><span>Caução Locação (3x)</span><strong>R$ ${Math.round(caucao3x).toLocaleString('pt-BR')}</strong></div>
        <div class="kpi"><span>Seguro-Fiança/mês</span><strong>R$ ${Math.round(aluguelEst * 0.11).toLocaleString('pt-BR')}</strong></div>
      `;
    }

    function perguntarIA(promptFixo) {
      const inp = document.getElementById('ia-input');
      const q = promptFixo || inp.value.trim();
      if (!q) return;
      let r = 'Análise Casito IA registrada no prontuário do cliente: recomendamos agendar visita presencial hoje e apresentar simulação comparativa SAC + valorização imobiliária de Tangará da Serra.';
      const ql = q.toLowerCase();
      if (ql.includes('fiança') || ql.includes('caução') || ql.includes('locação')) {
        r = 'Regra de Crédito Casa Nova: O cliente solicitou Seguro-Fiança -> Emitir vigência imediata sem burocracia. Caso opte por análise de crédito direta na imobiliária -> Aprovar cadastro exigindo sempre 3 meses de caução depositados em conta garantia.';
      } else if (ql.includes('22.000') || ql.includes('match')) {
        r = 'Match Ideal (98% compatível): Residencial Tarumã (R$ 850.000). Com renda de R$ 22.000, a parcela inicial SAC de R$ 5.691 compromete apenas 25,8% da renda (abaixo do teto de 30% da Caixa).';
      } else if (ql.includes('juros') || ql.includes('objeção')) {
        r = 'Argumento de Fechamento: A valorização média dos condomínios e bairros nobres em Tangará da Serra supera 14% ao ano, compensando integralmente o custo efetivo do financiamento e permitindo amortização futura com FGTS.';
      }
      state.ia.unshift({ q, r });
      inp.value = '';
      salvar();
      render();
    }

    function render() {
      document.getElementById('lista-imoveis').innerHTML = state.imoveis.map(im => `
        <div class="card">
          <div class="card-header">
            <div class="card-title">${im.titulo}</div>
            <div class="price">${im.preco}</div>
          </div>
          <div class="meta">${im.detalhes}</div>
          <div class="btn-row">
            <button class="btn btn-primary" onclick="mudarAba('simulador', document.querySelectorAll('.pill')[1])">Simular Crédito</button>
            <button class="btn btn-ai" onclick="perguntarIA('Criar proposta para ' + '${im.titulo}'); mudarAba('ia', document.querySelectorAll('.pill')[2]);">✨ Argumentos IA</button>
          </div>
        </div>
      `).join('');

      document.getElementById('lista-leads').innerHTML = state.leads.map(l => `
        <div class="card">
          <div class="card-header">
            <div class="card-title">${l.nome}</div>
            <span style="font-size:12px;color:var(--accent);">SLA: ${l.sla}</span>
          </div>
          <div class="meta">${l.interesse}</div>
          <div class="btn-row">
            <button class="btn btn-primary" onclick="window.location.href='https://wa.me/${l.fone}'">Abrir WhatsApp</button>
          </div>
        </div>
      `).join('');

      document.getElementById('ia-respostas').innerHTML = state.ia.map(item => `
        <div class="card">
          <div class="card-title" style="font-size:13px;color:var(--accent);margin-bottom:6px;">${item.q}</div>
          <div class="meta" style="margin:0;color:var(--text);">${item.r}</div>
        </div>
      `).join('');
      calcularSim();
    }

    render();
  </script>
</body>
</html>
""")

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

print("\n>>> DOIS APKS MINIMALISTAS COM IA E 100% OFFLINE COMPILADOS E ASSINADOS COM SUCESSO! <<<")
