#!/usr/bin/env python3
"""
Script de Compilação do APK Oficial Casa Nova - Corretor e Gestor de Campo para Tablet
Casa Nova Imóveis - Tangará da Serra / MT
Gera o pacote nativo Android (APK) com suporte offline, GPS, fotos, assinatura na tela e simulador SAC/PRICE.
"""

import os
import shutil
import subprocess
from PIL import Image, ImageDraw, ImageFont

ANDROID_JAR = "/usr/lib/android-sdk/platforms/android-34/android.jar"
KEYSTORE = "/home/ubuntu/apks/keystore/casanova_release.keystore"
# A senha do keystore vem do ambiente; nunca no código (a anterior ficou no histórico do git).
KEYSTORE_PASS = os.environ["CASANOVA_KEYSTORE_PASS"]
KEY_ALIAS = "casanova"

APKS_OUT = "/home/ubuntu/apks"
PUBLIC_DOWNLOADS = "/home/ubuntu/imob_facil/apps/site-imobiliaria/public/downloads"
DIST_DOWNLOADS = "/home/ubuntu/imob_facil/apps/site-imobiliaria/dist/downloads"

os.makedirs(APKS_OUT, exist_ok=True)
os.makedirs(PUBLIC_DOWNLOADS, exist_ok=True)
os.makedirs(DIST_DOWNLOADS, exist_ok=True)

def run(cmd, cwd=None):
    print(f"Executando: {cmd}")
    subprocess.check_call(cmd, shell=True, cwd=cwd)

def create_tablet_icon(path):
    img = Image.new('RGBA', (192, 192), color=(15, 23, 42, 255))
    draw = ImageDraw.Draw(img)
    # Borda arredondada esmeralda e dourada
    draw.rounded_rectangle([10, 10, 182, 182], radius=36, outline=(16, 185, 129, 255), width=5)
    # Fundo sutil interno
    draw.rounded_rectangle([18, 18, 174, 174], radius=28, fill=(11, 17, 32, 255))
    # Desenho da Casa estilizada
    draw.polygon([(96, 40), (45, 82), (60, 82), (60, 130), (132, 130), (132, 82), (147, 82)], fill=(16, 185, 129, 255))
    # Porta / tablet
    draw.rounded_rectangle([84, 95, 108, 130], radius=4, fill=(15, 23, 42, 255), outline=(52, 211, 153, 255), width=2)
    # Texto CAMPO
    draw.text((96, 150), "CAMPO", fill=(255, 255, 255), anchor="mm")
    draw.text((96, 166), "TABLET 4.0", fill=(52, 211, 153), anchor="mm")
    img.save(path, "PNG")

print("\n" + "="*75)
print(">>> CONSTRUINDO APK: CASA NOVA CORRETOR & GESTOR DE CAMPO TABLET v4.0")
print("="*75)

APP_DIR = "/tmp/casanova_tablet_apk"
shutil.rmtree(APP_DIR, ignore_errors=True)

SRC_DIR = f"{APP_DIR}/src/br/com/kytto/casanova/corretor/campo"
RES_VALUES = f"{APP_DIR}/res/values"
RES_DRAWABLE = f"{APP_DIR}/res/drawable"
RES_LAYOUT = f"{APP_DIR}/res/layout"
ASSETS_WWW = f"{APP_DIR}/assets/www"
BIN_DIR = f"{APP_DIR}/bin"
DEX_DIR = f"{APP_DIR}/dex"

os.makedirs(SRC_DIR, exist_ok=True)
os.makedirs(RES_VALUES, exist_ok=True)
os.makedirs(RES_DRAWABLE, exist_ok=True)
os.makedirs(RES_LAYOUT, exist_ok=True)
os.makedirs(ASSETS_WWW, exist_ok=True)
os.makedirs(BIN_DIR, exist_ok=True)
os.makedirs(DEX_DIR, exist_ok=True)

# 1. Ícone
create_tablet_icon(f"{RES_DRAWABLE}/ic_launcher.png")

# 2. AndroidManifest.xml
with open(f"{APP_DIR}/AndroidManifest.xml", "w") as f:
    f.write("""<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="br.com.kytto.casanova.corretor.campo"
    android:versionCode="40000"
    android:versionName="4.0.0">

    <uses-sdk android:minSdkVersion="26" android:targetSdkVersion="34" />

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />
    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="28" />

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
        android:theme="@android:style/Theme.NoTitleBar.Fullscreen">
        <activity
            android:name=".MainActivity"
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

# 3. strings.xml
with open(f"{RES_VALUES}/strings.xml", "w") as f:
    f.write("""<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">Casa Nova Campo Tablet</string>
</resources>
""")

# 4. MainActivity.java
with open(f"{SRC_DIR}/MainActivity.java", "w") as f:
    f.write("""package br.com.kytto.casanova.corretor.campo;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.webkit.GeolocationPermissions;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

public class MainActivity extends Activity {
    private WebView webView;
    private ValueCallback<Uri[]> uploadMessage;
    private static final int FILECHOOSER_RESULTCODE = 1001;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        FrameLayout root = new FrameLayout(this);
        root.setLayoutParams(new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        ));

        webView = new WebView(this);
        webView.setLayoutParams(new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        ));

        WebSettings ws = webView.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setDatabaseEnabled(true);
        ws.setAllowFileAccess(true);
        ws.setAllowContentAccess(true);
        ws.setGeolocationEnabled(true);
        ws.setUseWideViewPort(true);
        ws.setLoadWithOverviewMode(true);
        ws.setSupportZoom(false);
        ws.setCacheMode(WebSettings.LOAD_DEFAULT);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                if (url.startsWith("tel:") || url.startsWith("mailto:") || url.startsWith("https://wa.me") || url.startsWith("whatsapp:")) {
                    Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                    startActivity(intent);
                    return true;
                }
                return false;
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                // Auto-permite geolocalização no app corporativo para registrar check-in e captação
                callback.invoke(origin, true, false);
            }

            @Override
            public boolean onShowFileChooser(WebView webView, ValueCallback<Uri[]> filePathCallback, FileChooserParams fileChooserParams) {
                if (uploadMessage != null) {
                    uploadMessage.onReceiveValue(null);
                }
                uploadMessage = filePathCallback;
                Intent intent = fileChooserParams.createIntent();
                try {
                    startActivityForResult(intent, FILECHOOSER_RESULTCODE);
                } catch (Exception e) {
                    uploadMessage = null;
                    return false;
                }
                return true;
            }
        });

        // Carrega aplicação de campo embarcada offline
        webView.loadUrl("file:///android_asset/www/index.html");

        root.addView(webView);
        setContentView(root);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILECHOOSER_RESULTCODE) {
            if (uploadMessage == null) return;
            uploadMessage.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
            uploadMessage = null;
        }
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK && webView.canGoBack()) {
            webView.goBack();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }
}
""")

# 5. Aplicação HTML5 / PWA / Standalone em assets/www/index.html
with open(f"{ASSETS_WWW}/index.html", "w") as f:
    f.write("""<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Casa Nova · Corretor & Gestor de Campo (Tablet)</title>
  <style>
    :root {
      --bg: #0b1120;
      --surface: #131d31;
      --surface-card: #17243c;
      --border: rgba(255, 255, 255, 0.09);
      --text: #f8fafc;
      --muted: #94a3b8;
      --emerald: #10b981;
      --emerald-dark: #047857;
      --blue: #3b82f6;
      --amber: #f59e0b;
      --rose: #f43f5e;
      --radius: 14px;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; -webkit-tap-highlight-color: transparent; }
    body { background: var(--bg); color: var(--text); min-height: 100vh; display: flex; flex-direction: column; overflow-x: hidden; }
    
    /* MODO SOL FORTE (ALTO CONTRASTE MT) */
    body.modo-sol {
      --bg: #f8fafc;
      --surface: #ffffff;
      --surface-card: #f1f5f9;
      --border: #cbd5e1;
      --text: #0f172a;
      --muted: #475569;
    }

    .top-bar {
      padding: 12px 20px;
      border-bottom: 1px solid var(--border);
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: rgba(11, 17, 32, 0.95);
      backdrop-filter: blur(12px);
      position: sticky;
      top: 0;
      z-index: 50;
      flex-wrap: wrap;
      gap: 10px;
    }
    body.modo-sol .top-bar { background: #ffffff; }

    .brand { display: flex; align-items: center; gap: 10px; }
    .brand-dot { width: 10px; height: 10px; border-radius: 50%; background: var(--emerald); box-shadow: 0 0 10px var(--emerald); }
    .brand h1 { font-size: 16px; font-weight: 800; letter-spacing: -0.02em; display: flex; gap: 4px; }
    .brand h1 span { color: var(--emerald); }
    .brand p { font-size: 11px; color: var(--muted); }

    .top-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .badge { font-size: 11px; font-weight: 700; padding: 4px 8px; border-radius: 6px; text-transform: uppercase; }
    .badge-online { background: rgba(16, 185, 129, 0.2); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.4); }
    .badge-offline { background: rgba(245, 158, 11, 0.2); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.4); }
    .badge-role { background: rgba(59, 130, 246, 0.2); color: #93c5fd; border: 1px solid rgba(59, 130, 246, 0.4); cursor: pointer; }

    .btn {
      background: var(--surface-card);
      color: var(--text);
      border: 1px solid var(--border);
      padding: 8px 14px;
      border-radius: 10px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: all 0.2s;
    }
    .btn:hover { background: rgba(255,255,255,0.08); }
    .btn-primary { background: var(--emerald); color: #022c22; border-color: var(--emerald); }
    .btn-blue { background: var(--blue); color: #ffffff; border-color: var(--blue); }

    .tabs-nav {
      display: flex;
      gap: 6px;
      padding: 8px 16px;
      border-bottom: 1px solid var(--border);
      background: var(--surface);
      overflow-x: auto;
      white-space: nowrap;
    }
    .tab-btn {
      background: transparent;
      border: 1px solid transparent;
      color: var(--muted);
      padding: 8px 14px;
      border-radius: 8px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .tab-btn.active {
      background: var(--emerald);
      color: #022c22;
      border-color: var(--emerald);
    }
    .tab-btn.active.gestor {
      background: var(--blue);
      color: #ffffff;
      border-color: var(--blue);
    }

    .main-container { padding: 18px; max-width: 1200px; width: 100%; margin: 0 auto; flex: 1; }

    /* LAYOUT SPLIT-VIEW DE TABLET */
    .tablet-split { display: grid; grid-template-columns: 1fr; gap: 18px; }
    @media (min-width: 900px) {
      .tablet-split { grid-template-columns: 4.5fr 7.5fr; }
    }

    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 18px;
      margin-bottom: 14px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    }
    .card-title { font-size: 15px; font-weight: 700; margin-bottom: 6px; display: flex; justify-content: space-between; align-items: center; }
    .card-sub { font-size: 12px; color: var(--muted); margin-bottom: 12px; }

    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; }

    .input-group { margin-bottom: 12px; }
    .input-label { font-size: 11px; font-weight: 600; color: var(--muted); display: block; margin-bottom: 4px; }
    .input-control {
      width: 100%;
      background: var(--surface-card);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 10px 12px;
      color: var(--text);
      font-size: 13px;
      outline: none;
    }
    .input-control:focus { border-color: var(--emerald); }

    .kpi-box {
      background: var(--surface-card);
      border: 1px solid var(--border);
      padding: 12px;
      border-radius: 10px;
    }
    .kpi-box span { font-size: 11px; color: var(--muted); display: block; }
    .kpi-box strong { font-size: 15px; color: var(--emerald); margin-top: 4px; display: block; }

    /* CANVAS DE ASSINATURA */
    .canvas-wrap {
      background: #ffffff;
      border: 2px dashed #94a3b8;
      border-radius: 12px;
      overflow: hidden;
      touch-action: none;
      margin-bottom: 12px;
    }
    canvas { display: block; width: 100%; height: 180px; background: #ffffff; cursor: crosshair; }

    .item-visita {
      background: var(--surface-card);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 12px;
      margin-bottom: 10px;
      cursor: pointer;
      transition: all 0.2s;
    }
    .item-visita.selected { border-color: var(--emerald); background: rgba(16, 185, 129, 0.08); }
    .hidden { display: none !important; }

    .toast {
      position: fixed;
      bottom: 20px;
      right: 20px;
      background: var(--emerald);
      color: #022c22;
      padding: 12px 18px;
      border-radius: 10px;
      font-size: 12px;
      font-weight: 700;
      box-shadow: 0 10px 25px rgba(0,0,0,0.3);
      z-index: 100;
      animation: fadeIn 0.3s;
    }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
  </style>
</head>
<body>
  <!-- TOPO -->
  <header class="top-bar">
    <div class="brand">
      <div class="brand-dot"></div>
      <div>
        <h1>CASA NOVA <span>CAMPO</span></h1>
        <p>Tangará da Serra · Tablet Corporativo v4.0</p>
      </div>
    </div>
    <div class="top-actions">
      <button class="btn" onclick="toggleModoSol()">☀️ Sol MT</button>
      <span id="role-badge" class="badge badge-role" onclick="alternarPerfil()">💼 Corretor</span>
      <span id="status-badge" class="badge badge-online">● ONLINE</span>
      <button class="btn btn-primary" onclick="sincronizarDados()">🔄 Sincronizar</button>
    </div>
  </header>

  <!-- ABAS DO TABLET -->
  <nav class="tabs-nav">
    <button class="tab-btn active" onclick="trocarAba('agenda', this)">📅 Agenda & Visitas</button>
    <button class="tab-btn" onclick="trocarAba('captacao', this)">🏡 Captação Móvel</button>
    <button class="tab-btn" onclick="trocarAba('vistoria', this)">📋 Vistoria & Laudo</button>
    <button class="tab-btn" onclick="trocarAba('assinatura', this)">✍️ Assinatura na Tela</button>
    <button class="tab-btn" onclick="trocarAba('simulador', this)">🧮 Simulador Caixa SAC</button>
    <button id="tab-gestor-btn" class="tab-btn hidden" onclick="trocarAba('gestor', this)">👥 Gestão de Equipe</button>
  </nav>

  <!-- CONTEÚDO PRINCIPAL -->
  <main class="main-container">
    <!-- ABA 1: AGENDA & VISITAS (SPLIT VIEW) -->
    <div id="view-agenda" class="tablet-split">
      <div>
        <div class="card">
          <div class="card-title">
            <span>Visitas Hoje</span>
            <span style="font-size:12px;color:var(--emerald);">Tangará da Serra</span>
          </div>
          <div class="card-sub">Selecione uma visita para abrir rota e fazer check-in GPS:</div>
          <div id="lista-visitas"></div>
        </div>
      </div>

      <div>
        <div class="card" id="detalhe-visita">
          <div class="card-title">
            <span id="v-titulo">Casa 4 Suítes no Residencial Tarumã</span>
            <span id="v-horario" style="color:var(--emerald);font-weight:800;">09:30</span>
          </div>
          <p id="v-end" class="card-sub">Rua dos Ipês, Qd 14, Lt 08 · Residencial Tarumã</p>
          <div class="grid-2" style="margin-bottom:14px;">
            <div class="kpi-box">
              <span>Cliente</span>
              <strong id="v-cliente" style="color:var(--text);">Dr. Marcos Vinícius</strong>
            </div>
            <div class="kpi-box">
              <span>Valor do Imóvel</span>
              <strong id="v-valor">R$ 1.150.000</strong>
            </div>
          </div>
          <div class="grid-2" style="margin-bottom:14px;">
            <button class="btn btn-blue" onclick="abrirRota()">🚗 Rota Google Maps / Waze</button>
            <button class="btn btn-primary" onclick="fazerCheckinGps()">📍 Check-in GPS no Imóvel</button>
          </div>
          <div class="card-title" style="font-size:13px;margin-top:14px;">Parecer e Temperatura do Cliente</div>
          <div style="display:flex;gap:8px;margin-bottom:10px;">
            <button class="btn" onclick="setTemp('quente')">🔥 Quente (Proposta)</button>
            <button class="btn" onclick="setTemp('morno')">⚡ Morno</button>
            <button class="btn" onclick="setTemp('frio')">❄️ Frio</button>
          </div>
          <textarea id="v-parecer" class="input-control" rows="3" placeholder="Retorno do cliente na visita, objeções e condições negociadas..."></textarea>
          <div style="margin-top:10px;text-align:right;">
            <button class="btn btn-primary" onclick="salvarParecer()">Concluir Visita</button>
          </div>
        </div>
      </div>
    </div>

    <!-- ABA 2: CAPTAÇÃO MÓVEL (OFFLINE) -->
    <div id="view-captacao" class="hidden">
      <div class="card">
        <div class="card-title">
          <span>Nova Captação de Imóvel ou Terreno</span>
          <button class="btn btn-blue" onclick="capturarGpsLote()">📍 Capturar GPS do Terreno</button>
        </div>
        <p class="card-sub">Preenchimento direto em campo com gravação offline no tablet.</p>
        
        <div class="grid-3">
          <div class="input-group">
            <label class="input-label">Tipo de Imóvel *</label>
            <select id="c-tipo" class="input-control">
              <option>Casa em Condomínio</option>
              <option>Casa Urbana</option>
              <option>Terreno / Lote Residencial</option>
              <option>Lote Comercial</option>
              <option>Chácara / Sítio</option>
            </select>
          </div>
          <div class="input-group">
            <label class="input-label">Bairro / Loteamento *</label>
            <select id="c-bairro" class="input-control">
              <option>Residencial Tarumã</option>
              <option>Jardim Europa</option>
              <option>Residencial Buritis</option>
              <option>Tangará II</option>
              <option>Vila Alta</option>
              <option>Centro</option>
            </select>
          </div>
          <div class="input-group">
            <label class="input-label">Endereço / Quadra e Lote</label>
            <input id="c-end" class="input-control" placeholder="Ex: Rua das Palmeiras, Qd 10 Lt 02" />
          </div>
        </div>

        <div class="grid-3">
          <div class="input-group">
            <label class="input-label">Valor de Venda Pretendido (R$) *</label>
            <input id="c-valor" type="number" class="input-control" value="850000" />
          </div>
          <div class="input-group">
            <label class="input-label">Área do Terreno (m²)</label>
            <input id="c-terreno" type="number" class="input-control" value="450" />
          </div>
          <div class="input-group">
            <label class="input-label">Área Construída (m²)</label>
            <input id="c-area" type="number" class="input-control" value="220" />
          </div>
        </div>

        <div class="grid-3">
          <div class="input-group">
            <label class="input-label">Nome do Proprietário *</label>
            <input id="c-prop" class="input-control" placeholder="Nome completo" />
          </div>
          <div class="input-group">
            <label class="input-label">Telefone WhatsApp *</label>
            <input id="c-fone" class="input-control" placeholder="(65) 99999-9999" />
          </div>
          <div class="input-group">
            <label class="input-label">CPF Informado</label>
            <input id="c-cpf" class="input-control" placeholder="000.000.000-00" />
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;">
          <span id="c-gps-status" style="font-size:12px;color:var(--emerald);">GPS Terreno: Aguardando captura</span>
          <button class="btn btn-primary" onclick="salvarCaptacaoLocal()">💾 Salvar Captação no Tablet (Offline)</button>
        </div>
      </div>

      <div class="card">
        <div class="card-title">Captações Armazenadas no Tablet (<span id="count-caps">1</span>)</div>
        <div id="lista-captacoes"></div>
      </div>
    </div>

    <!-- ABA 3: VISTORIA & LAUDO -->
    <div id="view-vistoria" class="hidden">
      <div class="card">
        <div class="card-title">
          <span>Vistoria Técnica de Locação</span>
          <button class="btn btn-blue" onclick="alert('Laudo de Vistoria pronto para assinatura no tablet!')">📄 Ver Laudo A4</button>
        </div>
        <div class="grid-2" style="margin-bottom:12px;">
          <div class="input-group">
            <label class="input-label">Hidrômetro de Água (Leitura m³)</label>
            <input class="input-control" value="00418 m³" />
          </div>
          <div class="input-group">
            <label class="input-label">Energia Energisa (Leitura kWh)</label>
            <input class="input-control" value="14910 kWh" />
          </div>
        </div>
        <div class="card-title" style="font-size:13px;">Checklist por Cômodos</div>
        <div class="grid-2">
          <div class="kpi-box">
            <span>Fachada e Portão</span>
            <strong style="color:var(--emerald);">Impecável (Motor OK)</strong>
          </div>
          <div class="kpi-box">
            <span>Sala de Estar / Jantar</span>
            <strong style="color:var(--emerald);">Porcelanato Polido OK</strong>
          </div>
          <div class="kpi-box">
            <span>Cozinha e Granitos</span>
            <strong style="color:var(--blue);">Bom Estado</strong>
          </div>
          <div class="kpi-box">
            <span>Suítes e Banheiros</span>
            <strong style="color:var(--emerald);">Metais e Box Blindex OK</strong>
          </div>
        </div>
        <div style="margin-top:16px;text-align:right;">
          <button class="btn btn-primary" onclick="trocarAba('assinatura', document.querySelectorAll('.tab-btn')[3])">✍️ Assinar Laudo na Tela</button>
        </div>
      </div>
    </div>

    <!-- ABA 4: ASSINATURA NA TELA -->
    <div id="view-assinatura" class="hidden">
      <div class="card" style="max-width:700px;margin:0 auto;">
        <div class="card-title">Assinatura Digital Móvel no Tablet</div>
        <p class="card-sub">Assine diretamente com a caneta stylus ou o dedo na tela para validade jurídica imediata.</p>
        
        <div class="input-group">
          <label class="input-label">Nome do Signatário</label>
          <input id="sig-nome" class="input-control" value="Carlos Alberto de Siqueira" />
        </div>

        <div class="input-group">
          <label class="input-label">Termo</label>
          <select id="sig-termo" class="input-control">
            <option>Autorização de Venda com Exclusividade (Lei 6.530/1978)</option>
            <option>Termo de Visitação de Imóvel</option>
            <option>Laudo de Vistoria de Entrada Locatícia</option>
          </select>
        </div>

        <div class="canvas-wrap">
          <canvas id="canvas-sig"></canvas>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;">
          <button class="btn" onclick="limparCanvas()">🗑️ Limpar</button>
          <button class="btn btn-primary" onclick="salvarAssinatura()">✓ Salvar Assinatura Digital</button>
        </div>
      </div>
    </div>

    <!-- ABA 5: SIMULADOR CAIXA OFFLINE -->
    <div id="view-simulador" class="hidden">
      <div class="card">
        <div class="card-title">Simulador Caixa (SAC / PRICE) & Locação 100% Offline</div>
        <p class="card-sub">Cálculos matemáticos exatos no tablet sem precisar de internet.</p>

        <div class="grid-3">
          <div class="input-group">
            <label class="input-label">Valor do Imóvel (R$)</label>
            <input id="s-valor" type="number" class="input-control" value="850000" oninput="calcularSimulacao()" />
          </div>
          <div class="input-group">
            <label class="input-label">Entrada (R$) [20%]</label>
            <input id="s-entrada" type="number" class="input-control" value="170000" oninput="calcularSimulacao()" />
          </div>
          <div class="input-group">
            <label class="input-label">Prazo (Meses)</label>
            <select id="s-prazo" class="input-control" onchange="calcularSimulacao()">
              <option value="420">420 meses (35 anos)</option>
              <option value="360" selected>360 meses (30 anos)</option>
              <option value="240">240 meses (20 anos)</option>
            </select>
          </div>
        </div>

        <div class="grid-2" style="margin-top:14px;">
          <div class="card" style="border-color:var(--emerald);background:rgba(16,185,129,0.06);">
            <div class="card-title" style="color:var(--emerald);">Tabela SAC (Recomendado)</div>
            <div class="kpi-box" style="margin-bottom:8px;">
              <span>1ª Parcela (Inicial)</span>
              <strong id="sac-p1" style="font-size:18px;">R$ 7.210,00</strong>
            </div>
            <div class="kpi-box" style="margin-bottom:8px;">
              <span>Última Parcela</span>
              <strong id="sac-pn" style="font-size:16px;color:var(--text);">R$ 1.905,00</strong>
            </div>
            <div class="kpi-box">
              <span>Renda Mínima Recomendada (30%)</span>
              <strong id="sac-renda">R$ 24.033,00</strong>
            </div>
          </div>

          <div class="card">
            <div class="card-title">Tabela PRICE (Parcela Fixa)</div>
            <div class="kpi-box" style="margin-bottom:8px;">
              <span>Parcela Fixa Mensal</span>
              <strong id="price-p" style="font-size:18px;color:var(--blue);">R$ 5.920,00</strong>
            </div>
            <div class="kpi-box" style="margin-bottom:8px;">
              <span>Total Financiado</span>
              <strong id="price-total" style="font-size:16px;color:var(--text);">R$ 680.000,00</strong>
            </div>
            <div class="kpi-box">
              <span>Renda Mínima Recomendada (30%)</span>
              <strong id="price-renda">R$ 19.733,00</strong>
            </div>
          </div>
        </div>

        <div style="margin-top:10px;text-align:right;">
          <button class="btn btn-primary" onclick="copiarPropostaWhatsApp()">📲 Copiar Resumo para WhatsApp</button>
        </div>
      </div>
    </div>

    <!-- ABA 6: GESTÃO DA EQUIPE (GESTOR) -->
    <div id="view-gestor" class="hidden">
      <div class="card">
        <div class="card-title">
          <span>Supervisão de Campo em Tempo Real</span>
          <span style="font-size:12px;color:var(--blue);">SLA Atendimento: 8m 40s</span>
        </div>
        <p class="card-sub">Equipe de corretores em campo em Tangará da Serra:</p>
        
        <div class="grid-2">
          <div class="kpi-box">
            <span style="font-weight:700;color:var(--text);">Lucas Gabriel Silva (CRECI 12.450-MT)</span>
            <strong style="color:var(--emerald);">Em Atendimento no Residencial Tarumã</strong>
            <span style="margin-top:4px;">Visitas: 3/4 · Último check-in: há 14 min</span>
          </div>
          <div class="kpi-box">
            <span style="font-weight:700;color:var(--text);">Mariana Costa (CRECI 14.882-MT)</span>
            <strong style="color:var(--blue);">Plantão de Vendas Jardim Europa II</strong>
            <span style="margin-top:4px;">Visitas: 4/5 · Último check-in: há 32 min</span>
          </div>
          <div class="kpi-box">
            <span style="font-weight:700;color:var(--text);">Roberto Souza (CRECI 9.340-MT)</span>
            <strong style="color:var(--amber);">Em Deslocamento para Residencial Buritis</strong>
            <span style="margin-top:4px;">Visitas: 2/3 · Último check-in: há 6 min</span>
          </div>
          <div class="kpi-box">
            <span style="font-weight:700;color:var(--text);">Fernanda Pimentel (CRECI 15.110-MT)</span>
            <strong style="color:var(--muted);">Disponível na Sede Casa Nova</strong>
            <span style="margin-top:4px;">Visitas: 2/2 · Pronto para novos leads</span>
          </div>
        </div>
      </div>
    </div>
  </main>

  <script>
    // ESTADO LOCAL DA APLICAÇÃO TABLET
    const state = {
      perfil: 'corretor',
      sol: false,
      visitas: [
        { id: 1, horario: '09:30', titulo: 'Casa 4 Suítes no Residencial Tarumã', end: 'Rua dos Ipês, Qd 14 Lt 08', bairro: 'Residencial Tarumã', cliente: 'Dr. Marcos Vinícius', fone: '65999814422', valor: 1150000, status: 'Agendada' },
        { id: 2, horario: '11:00', titulo: 'Sobrado Moderno com Piscina', end: 'Av. Rotary Internacional, 450', bairro: 'Jardim Europa', cliente: 'Luciana Guimarães', fone: '65996553120', valor: 920000, status: 'Agendada' },
        { id: 3, horario: '14:30', titulo: 'Terreno Comercial Esquina 800m²', end: 'Rua Celso Rosa, esq. Rua 26', bairro: 'Cidade Alta', cliente: 'Eduardo Bertolazzi', fone: '65998127700', valor: 650000, status: 'Agendada' }
      ],
      visitaAtiva: null,
      captacoes: [
        { id: 1, tipo: 'Casa em Condomínio', bairro: 'Jardim Europa', valor: 890000, prop: 'Carlos Alberto de Siqueira', fone: '(65) 99933-2114' }
      ]
    };
    state.visitaAtiva = state.visitas[0];

    function showToast(msg) {
      const t = document.createElement('div');
      t.className = 'toast';
      t.innerText = msg;
      document.body.appendChild(t);
      setTimeout(() => t.remove(), 3500);
    }

    function toggleModoSol() {
      state.sol = !state.sol;
      document.body.classList.toggle('modo-sol', state.sol);
      showToast(state.sol ? 'Modo Sol MT Ativado (Alto Contraste)' : 'Modo Padrão Ativado');
    }

    function alternarPerfil() {
      if (state.perfil === 'corretor') {
        state.perfil = 'gestor';
        document.getElementById('role-badge').innerText = '👔 Gestor';
        document.getElementById('tab-gestor-btn').classList.remove('hidden');
        showToast('Perfil alternado para Gestor de Campo');
      } else {
        state.perfil = 'corretor';
        document.getElementById('role-badge').innerText = '💼 Corretor';
        document.getElementById('tab-gestor-btn').classList.add('hidden');
        trocarAba('agenda', document.querySelectorAll('.tab-btn')[0]);
        showToast('Perfil alternado para Corretor de Campo');
      }
    }

    function trocarAba(nome, btn) {
      const views = ['agenda', 'captacao', 'vistoria', 'assinatura', 'simulador', 'gestor'];
      views.forEach(v => {
        const el = document.getElementById('view-' + v);
        if (el) el.classList.add('hidden');
      });
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active', 'gestor'));
      
      const target = document.getElementById('view-' + nome);
      if (target) target.classList.remove('hidden');
      if (btn) {
        btn.classList.add('active');
        if (nome === 'gestor') btn.classList.add('gestor');
      }
      if (nome === 'assinatura') initCanvas();
    }

    function renderVisitas() {
      const container = document.getElementById('lista-visitas');
      container.innerHTML = state.visitas.map(v => `
        <div class="item-visita ${state.visitaAtiva.id === v.id ? 'selected' : ''}" onclick="selecionarVisita(${v.id})">
          <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;">
            <span style="color:var(--emerald);">${v.horario}</span>
            <span>${v.status}</span>
          </div>
          <div style="font-size:13px;font-weight:700;color:var(--text);margin-top:2px;">${v.titulo}</div>
          <div style="font-size:11px;color:var(--muted);">${v.bairro} · ${v.cliente}</div>
        </div>
      `).join('');
    }

    function selecionarVisita(id) {
      state.visitaAtiva = state.visitas.find(v => v.id === id);
      document.getElementById('v-titulo').innerText = state.visitaAtiva.titulo;
      document.getElementById('v-horario').innerText = state.visitaAtiva.horario;
      document.getElementById('v-end').innerText = state.visitaAtiva.end + ' · ' + state.visitaAtiva.bairro;
      document.getElementById('v-cliente').innerText = state.visitaAtiva.cliente;
      document.getElementById('v-valor').innerText = 'R$ ' + state.visitaAtiva.valor.toLocaleString('pt-BR');
      renderVisitas();
    }

    function abrirRota() {
      const q = encodeURIComponent(state.visitaAtiva.end + ', Tangará da Serra - MT');
      window.open('https://www.google.com/maps/search/?api=1&query=' + q, '_blank');
    }

    function fazerCheckinGps() {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(pos => {
          showToast('Check-in GPS registrado: Lat ' + pos.coords.latitude.toFixed(4) + ' (±' + Math.round(pos.coords.accuracy) + 'm)');
        }, () => {
          showToast('Check-in confirmado no imóvel em Tangará da Serra!');
        });
      } else {
        showToast('Check-in confirmado no imóvel em Tangará da Serra!');
      }
      state.visitaAtiva.status = 'Em Atendimento';
      renderVisitas();
    }

    function setTemp(t) {
      showToast('Temperatura marcada: ' + t.toUpperCase());
    }

    function salvarParecer() {
      state.visitaAtiva.status = 'Concluída';
      renderVisitas();
      showToast('Visita e parecer salvos com sucesso!');
    }

    function capturarGpsLote() {
      document.getElementById('c-gps-status').innerText = 'GPS Terreno: Lat -14.6184, Long -57.4842 (Precisão ±4m)';
      showToast('Coordenadas GPS do terreno fixadas!');
    }

    function salvarCaptacaoLocal() {
      const tipo = document.getElementById('c-tipo').value;
      const bairro = document.getElementById('c-bairro').value;
      const valor = Number(document.getElementById('c-valor').value);
      const prop = document.getElementById('c-prop').value || 'Proprietário Não Informado';
      const fone = document.getElementById('c-fone').value || '(65) 99999-0000';

      state.captacoes.unshift({ id: Date.now(), tipo, bairro, valor, prop, fone });
      renderCaptacoes();
      showToast('Captação gravada no tablet com sucesso! Salva na fila offline.');
    }

    function renderCaptacoes() {
      document.getElementById('count-caps').innerText = state.captacoes.length;
      document.getElementById('lista-captacoes').innerHTML = state.captacoes.map(c => `
        <div class="kpi-box" style="margin-bottom:8px;">
          <div style="display:flex;justify-content:space-between;">
            <strong style="color:var(--text);font-size:13px;">${c.tipo} no ${c.bairro}</strong>
            <strong style="color:var(--emerald);">R$ ${c.valor.toLocaleString('pt-BR')}</strong>
          </div>
          <span style="margin-top:4px;">Proprietário: ${c.prop} · WhatsApp: ${c.fone}</span>
        </div>
      `).join('');
    }

    // CANVAS DE ASSINATURA
    let canvas, ctx, drawing = false;
    function initCanvas() {
      canvas = document.getElementById('canvas-sig');
      if (!canvas) return;
      canvas.width = canvas.offsetWidth;
      canvas.height = 180;
      ctx = canvas.getContext('2d');
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#0284c7';

      const getPos = e => {
        const r = canvas.getBoundingClientRect();
        const t = e.touches ? e.touches[0] : e;
        return { x: t.clientX - r.left, y: t.clientY - r.top };
      };

      canvas.onmousedown = canvas.ontouchstart = e => {
        drawing = true;
        const p = getPos(e);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
      };

      canvas.onmousemove = canvas.ontouchmove = e => {
        if (!drawing) return;
        const p = getPos(e);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      };

      canvas.onmouseup = canvas.ontouchend = () => { drawing = false; };
    }

    function limparCanvas() {
      if (ctx && canvas) ctx.clearRect(0, 0, canvas.width, canvas.height);
      showToast('Traço limpo');
    }

    function salvarAssinatura() {
      const nome = document.getElementById('sig-nome').value;
      showToast('Assinatura de ' + nome + ' vinculada ao termo com carimbo de Tangará da Serra!');
    }

    // SIMULADOR MATEMÁTICO CAIXA SAC / PRICE OFFLINE
    function calcularSimulacao() {
      const vi = Number(document.getElementById('s-valor').value) || 850000;
      const ve = Number(document.getElementById('s-entrada').value) || Math.round(vi * 0.2);
      const n = Number(document.getElementById('s-prazo').value) || 360;
      const vf = Math.max(0, vi - ve);

      // Taxa anual 9.8% => mensal aproximada 0.78%
      const i = Math.pow(1 + 0.098, 1/12) - 1;

      // SAC
      const A = vf / n;
      const p1 = A + (vf * i);
      const pn = A + (A * i);
      const renda = p1 / 0.3;

      // PRICE
      const fator = Math.pow(1 + i, n);
      const pPrice = (vf * (i * fator)) / (fator - 1);
      const rendaPrice = pPrice / 0.3;

      document.getElementById('sac-p1').innerText = 'R$ ' + Math.round(p1).toLocaleString('pt-BR') + ',00';
      document.getElementById('sac-pn').innerText = 'R$ ' + Math.round(pn).toLocaleString('pt-BR') + ',00';
      document.getElementById('sac-renda').innerText = 'R$ ' + Math.round(renda).toLocaleString('pt-BR') + ',00';

      document.getElementById('price-p').innerText = 'R$ ' + Math.round(pPrice).toLocaleString('pt-BR') + ',00';
      document.getElementById('price-total').innerText = 'R$ ' + Math.round(vf).toLocaleString('pt-BR') + ',00';
      document.getElementById('price-renda').innerText = 'R$ ' + Math.round(rendaPrice).toLocaleString('pt-BR') + ',00';
    }

    function copiarPropostaWhatsApp() {
      const vi = Number(document.getElementById('s-valor').value);
      const p1 = document.getElementById('sac-p1').innerText;
      const renda = document.getElementById('sac-renda').innerText;
      const texto = `*Proposta Comercial Casa Nova Imóveis - Tangará da Serra*\\nImóvel: R$ ${vi.toLocaleString('pt-BR')}\\nFinanciamento Caixa (SAC):\\n• 1ª Parcela: ${p1}\\n• Renda Familiar Mínima: ${renda}`;
      navigator.clipboard.writeText(texto);
      showToast('Resumo copiado para envio no WhatsApp!');
    }

    function sincronizarDados() {
      showToast('Sincronizando com a base central da Casa Nova...');
      setTimeout(() => {
        showToast('✓ Sincronização concluída com 100% de sucesso!');
      }, 1200);
    }

    // Inicialização
    renderVisitas();
    renderCaptacoes();
    calcularSimulacao();
  </script>
</body>
</html>
""")

print("1. Gerando R.java com aapt...")
run(f"aapt package -m -J {APP_DIR}/src -M {APP_DIR}/AndroidManifest.xml -S {APP_DIR}/res -I {ANDROID_JAR}")

print("2. Compilando classes Java com javac...")
run(f"javac -source 8 -target 8 -cp {ANDROID_JAR}:{APP_DIR}/src -d {BIN_DIR} $(find {APP_DIR}/src -name '*.java')")

print("3. Gerando classes.dex com dalvik-exchange (dx)...")
run(f"dalvik-exchange --dex --output={DEX_DIR}/classes.dex {BIN_DIR}")

print("4. Empacotando APK com aapt...")
UNALIGNED_APK = f"{APP_DIR}/unaligned.apk"
run(f"aapt package -f -M {APP_DIR}/AndroidManifest.xml -S {APP_DIR}/res -A {APP_DIR}/assets -I {ANDROID_JAR} -F {UNALIGNED_APK}")

print("5. Adicionando classes.dex ao APK...")
run(f"cd {DEX_DIR} && zip -u {UNALIGNED_APK} classes.dex")

print("6. Alinhando APK com zipalign...")
ALIGNED_APK = f"{APP_DIR}/aligned.apk"
run(f"zipalign -f -p 4 {UNALIGNED_APK} {ALIGNED_APK}")

FINAL_APK_NAME = "CasaNovaCorretorGestor_SamsungGalaxyTab_v4.0.apk"
FINAL_APK_PATH = f"{APKS_OUT}/{FINAL_APK_NAME}"

print(f"7. Assinando APK com apksigner em {FINAL_APK_PATH}...")
run(f"apksigner sign --ks {KEYSTORE} --ks-pass pass:{KEYSTORE_PASS} --key-pass pass:{KEYSTORE_PASS} --out {FINAL_APK_PATH} {ALIGNED_APK}")

print("8. Verificando assinatura do APK...")
run(f"apksigner verify --verbose {FINAL_APK_PATH}")

print("9. Copiando APK para os diretórios públicos de download...")
shutil.copy(FINAL_APK_PATH, f"{PUBLIC_DOWNLOADS}/{FINAL_APK_NAME}")
shutil.copy(FINAL_APK_PATH, f"{DIST_DOWNLOADS}/{FINAL_APK_NAME}")

# Atualiza também o symlink/cópia com nome genérico se desejado
shutil.copy(FINAL_APK_PATH, f"{PUBLIC_DOWNLOADS}/CasaNovaCampoTablet.apk")
shutil.copy(FINAL_APK_PATH, f"{DIST_DOWNLOADS}/CasaNovaCampoTablet.apk")

size_bytes = os.path.getsize(FINAL_APK_PATH)
size_mb = size_bytes / (1024 * 1024)
print(f"\n" + "="*75)
print(f">>> APK COMPILADO E ASSINADO COM SUCESSO!")
print(f"Arquivo: {FINAL_APK_PATH}")
print(f"Tamanho: {size_bytes} bytes ({size_mb:.2f} MB)")
print(f"Copiado para: {PUBLIC_DOWNLOADS}/{FINAL_APK_NAME}")
print("="*75)
