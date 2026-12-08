package br.com.kytto.casca;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.res.ColorStateList;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.graphics.Color;
import android.os.Bundle;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.GeolocationPermissions;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/**
 * Casca WebView dos aplicativos Casa Nova Campo, Casa Nova Cliente e Resolve Técnico.
 *
 * Segurança (relatório de testes 01/12/2026, itens S1 a S8):
 * - pede localização ou câmera apenas quando uma ação precisa da permissão (S1);
 * - só HTTPS: tráfego sem criptografia bloqueado no manifesto e na network_security_config (S2);
 * - a página recebe localização só se vier da origem do próprio app E o Android tiver liberado (S3);
 * - navegação restrita à origem do app; outros endereços abrem fora (navegador, discador, WhatsApp, mapas) (S4);
 * - sem acesso a arquivos ou conteúdo pelo WebView; os arquivos do app são servidos de dentro do APK sob a
 *   origem https do app (sem file://), o que permite usar a mesma origem da plataforma sem CORS.
 *
 * Configuração por app, nos meta-data do manifesto:
 *   casca.origem  https://casanova.kytto.com.br
 *   casca.inicio  caminho inicial (ex.: /app-campo/index.html ou /resolve/tecnico)
 *   casca.local   prefixo servido de assets/www (ex.: /app-campo/); vazio = tudo vem da rede
 */
public class MainActivity extends Activity {
    private static final int PEDIDO_PERMISSOES = 41;
    private static final int PEDIDO_ARQUIVO = 42;
    private static final int PEDIDO_CAMERA = 43;

    private WebView webView;
    private LinearLayout painelFalha;
    private TextView tituloFalha;
    private TextView descricaoFalha;
    private ProgressBar progresso;
    private String enderecoRetentativa;
    private String origem;
    private String inicio;
    private String prefixoLocal;
    private ValueCallback<Uri[]> arquivoPendente;
    private WebChromeClient.FileChooserParams seletorPendente;
    private String geoOrigemPendente;
    private GeolocationPermissions.Callback geoCallbackPendente;

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        lerConfiguracao();

        webView = new WebView(this);
        WebSettings ws = webView.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setGeolocationEnabled(true);
        ws.setAllowFileAccess(false);
        ws.setAllowContentAccess(false);
        ws.setAllowFileAccessFromFileURLs(false);
        ws.setAllowUniversalAccessFromFileURLs(false);
        ws.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        ws.setJavaScriptCanOpenWindowsAutomatically(false);
        ws.setSupportMultipleWindows(false);
        ws.setMediaPlaybackRequiresUserGesture(true);
        ws.setSaveFormData(false);
        // Identifica o app instalado para a página (ex.: não oferecer "baixar o APK" dentro do próprio app).
        ws.setUserAgentString(ws.getUserAgentString() + " CasaNovaApp/" + getPackageName() + "/" + versaoApp());
        WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);

        webView.setWebViewClient(new ClienteSeguro());
        webView.setWebChromeClient(new ClienteChrome());
        // O WebView não exibe PDF nem baixa arquivo: a ficha (link temporário, sem dado pessoal) abre fora do app.
        webView.setDownloadListener((url, agente, disposicao, mime, tamanho) -> {
            if (url != null && url.startsWith("https://")) abrirFora(url);
        });
        montarTela();

        if (estado == null || webView.restoreState(estado) == null) webView.loadUrl(origem + inicio);
    }

    private String versaoApp() {
        try {
            return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
        } catch (PackageManager.NameNotFoundException e) {
            return "0";
        }
    }

    private void lerConfiguracao() {
        try {
            ApplicationInfo ai = getPackageManager().getApplicationInfo(getPackageName(), PackageManager.GET_META_DATA);
            origem = ai.metaData.getString("casca.origem");
            inicio = ai.metaData.getString("casca.inicio", "/");
            prefixoLocal = ai.metaData.getString("casca.local", "");
        } catch (PackageManager.NameNotFoundException e) {
            throw new IllegalStateException("Configuração da casca ausente", e);
        }
        if (origem == null || !origem.startsWith("https://")) throw new IllegalStateException("A origem precisa ser https");
    }

    // ---------- S1: permissões em tempo de execução ----------

    private int dp(int valor) {
        return Math.round(valor * getResources().getDisplayMetrics().density);
    }

    private void montarTela() {
        FrameLayout raiz = new FrameLayout(this);
        raiz.addView(webView, new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        painelFalha = new LinearLayout(this);
        painelFalha.setOrientation(LinearLayout.VERTICAL);
        painelFalha.setGravity(Gravity.CENTER);
        painelFalha.setPadding(dp(24), dp(24), dp(24), dp(24));
        painelFalha.setBackgroundColor(Color.WHITE);
        tituloFalha = new TextView(this);
        tituloFalha.setTextColor(0xff0f172a);
        tituloFalha.setTextSize(24);
        tituloFalha.setGravity(Gravity.CENTER);
        if (android.os.Build.VERSION.SDK_INT >= 28) tituloFalha.setAccessibilityHeading(true);
        descricaoFalha = new TextView(this);
        descricaoFalha.setTextColor(0xff334155);
        descricaoFalha.setTextSize(16);
        descricaoFalha.setGravity(Gravity.CENTER);
        descricaoFalha.setPadding(0, dp(12), 0, dp(20));
        Button tentar = new Button(this);
        tentar.setText("Tentar novamente");
        tentar.setAllCaps(false);
        tentar.setMinHeight(dp(48));
        tentar.setOnClickListener(v -> webView.loadUrl(
            enderecoRetentativa == null ? origem + inicio : enderecoRetentativa));
        painelFalha.addView(tituloFalha);
        painelFalha.addView(descricaoFalha);
        painelFalha.addView(tentar);
        painelFalha.setVisibility(View.GONE);
        raiz.addView(painelFalha, new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        progresso = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progresso.setIndeterminate(true);
        progresso.setIndeterminateTintList(ColorStateList.valueOf(0xff0080a9));
        progresso.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        progresso.setVisibility(View.GONE);
        raiz.addView(progresso, new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, dp(3), Gravity.TOP));
        setContentView(raiz);
    }

    private void exibirFalha(WebResourceRequest req, boolean falhaPlataforma) {
        if (!req.isForMainFrame()) return;
        String url = req.getUrl().toString();
        enderecoRetentativa = "GET".equals(req.getMethod()) && daOrigem(url) ? url : origem + inicio;
        tituloFalha.setText(falhaPlataforma ? "Plataforma indisponível" : "Não foi possível abrir a página");
        descricaoFalha.setText(falhaPlataforma
            ? "Aguarde um momento e tente novamente."
            : "Confira sua conexão e tente abrir esta página novamente.");
        progresso.setVisibility(View.GONE);
        painelFalha.setVisibility(View.VISIBLE);
        webView.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        tituloFalha.announceForAccessibility(tituloFalha.getText());
    }

    private boolean localizacaoLiberada() {
        return checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
            || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    @Override
    public void onRequestPermissionsResult(int pedido, String[] permissoes, int[] resultados) {
        super.onRequestPermissionsResult(pedido, permissoes, resultados);
        if (pedido == PEDIDO_CAMERA) {
            abrirSeletorPendente();
            return;
        }
        if (pedido != PEDIDO_PERMISSOES) return;
        if (geoCallbackPendente != null) {
            boolean ok = localizacaoLiberada();
            geoCallbackPendente.invoke(geoOrigemPendente, ok, false);
            geoCallbackPendente = null;
            geoOrigemPendente = null;
        }
    }

    private boolean daOrigem(String url) {
        return url != null && (url.equals(origem) || url.startsWith(origem + "/"));
    }

    private class ClienteChrome extends WebChromeClient {
        // S3: só a origem do app recebe localização, e só se o Android liberou.
        @Override
        public void onGeolocationPermissionsShowPrompt(String origemPedido, GeolocationPermissions.Callback callback) {
            String o = origemPedido == null ? "" : origemPedido.replaceAll("/+$", "");
            if (!o.equals(origem)) {
                callback.invoke(origemPedido, false, false);
                return;
            }
            if (localizacaoLiberada()) {
                callback.invoke(origemPedido, true, false);
                return;
            }
            if (geoCallbackPendente != null) {
                callback.invoke(origemPedido, false, false);
                return;
            }
            geoOrigemPendente = origemPedido;
            geoCallbackPendente = callback;
            requestPermissions(
                new String[] {Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION},
                PEDIDO_PERMISSOES);
        }

        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (arquivoPendente != null) {
                callback.onReceiveValue(null);
                return true;
            }
            arquivoPendente = callback;
            seletorPendente = params;
            if (params.isCaptureEnabled() && checkSelfPermission(Manifest.permission.CAMERA)
                != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[] {Manifest.permission.CAMERA}, PEDIDO_CAMERA);
            } else {
                abrirSeletorPendente();
            }
            return true;
        }
    }

    private void abrirSeletorPendente() {
        if (seletorPendente == null) return;
        try {
            boolean video = false;
            for (String tipo : seletorPendente.getAcceptTypes()) {
                if (tipo != null && tipo.startsWith("video/")) video = true;
            }
            Intent intent = seletorPendente.isCaptureEnabled() && video
                ? new Intent(android.provider.MediaStore.ACTION_VIDEO_CAPTURE)
                    .putExtra(android.provider.MediaStore.EXTRA_VIDEO_QUALITY, 0)
                    .putExtra(android.provider.MediaStore.EXTRA_SIZE_LIMIT, 100L * 1024 * 1024)
                : seletorPendente.createIntent();
            startActivityForResult(intent, PEDIDO_ARQUIVO);
        } catch (ActivityNotFoundException | SecurityException e) {
            concluirSeletor(null);
            Toast.makeText(this, "Não foi possível abrir o seletor de arquivos.", Toast.LENGTH_LONG).show();
        }
    }

    private void concluirSeletor(Uri[] arquivos) {
        ValueCallback<Uri[]> callback = arquivoPendente;
        arquivoPendente = null;
        seletorPendente = null;
        if (callback != null) callback.onReceiveValue(arquivos);
    }

    @Override
    protected void onActivityResult(int pedido, int resultado, Intent dados) {
        super.onActivityResult(pedido, resultado, dados);
        if (pedido == PEDIDO_ARQUIVO) concluirSeletor(WebChromeClient.FileChooserParams.parseResult(resultado, dados));
    }

    // ---------- S4: lista de endereços e arquivos do app servidos de dentro do APK ----------

    private class ClienteSeguro extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, String url) {
            if (ehPdf(url)) {
                abrirFora(url);
                return true;
            }
            if (daOrigem(url) || url.startsWith("blob:" + origem + "/")) return false;
            if (url.startsWith("tel:") || url.startsWith("mailto:") || url.startsWith("geo:")
                || url.startsWith("whatsapp:") || url.startsWith("https://")) {
                abrirFora(url);
            }
            // http://, file://, content://, javascript: e qualquer outro esquema: bloqueados.
            return true;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
            String url = req.getUrl().toString();
            if (prefixoLocal.isEmpty() || !daOrigem(url)) return null;
            String caminho = req.getUrl().getPath();
            if (caminho == null || !caminho.startsWith(prefixoLocal)) return null;
            String arquivo = caminho.substring(prefixoLocal.length());
            if (arquivo.isEmpty()) arquivo = "index.html";
            if (arquivo.contains("..")) return naoEncontrado();
            try {
                InputStream in = getAssets().open("www/" + arquivo);
                Map<String, String> cabecalhos = new HashMap<>();
                cabecalhos.put("Cache-Control", "no-store");
                cabecalhos.put("X-Content-Type-Options", "nosniff");
                String mime = tipo(arquivo);
                String charset = "utf-8";
                if (!mime.startsWith("text/") && !mime.equals("application/json")) charset = "binary";
                return new WebResourceResponse(mime, charset, 200, "OK", cabecalhos, in);
            } catch (IOException e) {
                return naoEncontrado();
            }
        }

        @Override
        public void onPageStarted(WebView v, String url, android.graphics.Bitmap favicon) {
            painelFalha.setVisibility(View.GONE);
            webView.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_AUTO);
            progresso.setVisibility(View.VISIBLE);
        }

        @Override
        public void onPageFinished(WebView v, String url) {
            progresso.setVisibility(View.GONE);
        }

        @Override
        public void onReceivedError(WebView v, WebResourceRequest req, android.webkit.WebResourceError erro) {
            exibirFalha(req, false);
        }

        @Override
        public void onReceivedHttpError(WebView v, WebResourceRequest req, WebResourceResponse resposta) {
            if (resposta.getStatusCode() >= 500) exibirFalha(req, true);
        }
    }

    /** Ficha em PDF da plataforma: abre no leitor do aparelho. */
    private boolean ehPdf(String url) {
        if (!daOrigem(url)) return false;
        String caminho = Uri.parse(url).getPath();
        return caminho != null && caminho.endsWith(".pdf");
    }

    private static WebResourceResponse naoEncontrado() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<String, String>(), null);
    }

    private static String tipo(String arquivo) {
        if (arquivo.endsWith(".html")) return "text/html";
        if (arquivo.endsWith(".js")) return "text/javascript";
        if (arquivo.endsWith(".css")) return "text/css";
        if (arquivo.endsWith(".json")) return "application/json";
        if (arquivo.endsWith(".svg")) return "image/svg+xml";
        if (arquivo.endsWith(".png")) return "image/png";
        return "application/octet-stream";
    }

    private void abrirFora(String url) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, "Nenhum app para abrir este endereço.", Toast.LENGTH_SHORT).show();
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle estado) {
        super.onSaveInstanceState(estado);
        webView.saveState(estado);
    }

    @Override
    public boolean onKeyDown(int tecla, KeyEvent evento) {
        if (tecla == KeyEvent.KEYCODE_BACK && webView.canGoBack()) {
            painelFalha.setVisibility(View.GONE);
            webView.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_AUTO);
            webView.goBack();
            return true;
        }
        return super.onKeyDown(tecla, evento);
    }
}
