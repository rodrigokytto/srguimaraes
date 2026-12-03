package br.com.kytto.casca;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.view.KeyEvent;
import android.webkit.GeolocationPermissions;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Casca WebView única dos apps Casa Nova (campo do tablet e Resolve Técnico).
 *
 * Segurança (relatório de testes 01/12/2026, itens S1 a S8):
 * - pede as permissões de localização e câmera ao Android em tempo de execução (S1);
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

    private WebView webView;
    private String origem;
    private String inicio;
    private String prefixoLocal;
    private ValueCallback<Uri[]> arquivoPendente;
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
        setContentView(webView);

        pedirPermissoesFaltando();
        if (estado != null) webView.restoreState(estado);
        else webView.loadUrl(origem + inicio);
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

    private void pedirPermissoesFaltando() {
        List<String> faltando = new ArrayList<>();
        for (String p : new String[] {
            Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.CAMERA
        }) {
            if (checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) faltando.add(p);
        }
        if (!faltando.isEmpty()) requestPermissions(faltando.toArray(new String[0]), PEDIDO_PERMISSOES);
    }

    private boolean localizacaoLiberada() {
        return checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
            || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    @Override
    public void onRequestPermissionsResult(int pedido, String[] permissoes, int[] resultados) {
        super.onRequestPermissionsResult(pedido, permissoes, resultados);
        if (pedido != PEDIDO_PERMISSOES) return;
        if (geoCallbackPendente != null) {
            boolean ok = localizacaoLiberada();
            geoCallbackPendente.invoke(geoOrigemPendente, ok, false);
            geoCallbackPendente = null;
            geoOrigemPendente = null;
        }
        if (!localizacaoLiberada()) {
            Toast.makeText(this, "Sem permissão de localização, o check-in não funciona.", Toast.LENGTH_LONG).show();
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
            geoOrigemPendente = origemPedido;
            geoCallbackPendente = callback;
            requestPermissions(
                new String[] {Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION},
                PEDIDO_PERMISSOES);
        }

        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (arquivoPendente != null) arquivoPendente.onReceiveValue(null);
            arquivoPendente = callback;
            try {
                startActivityForResult(params.createIntent(), PEDIDO_ARQUIVO);
                return true;
            } catch (ActivityNotFoundException e) {
                arquivoPendente = null;
                return false;
            }
        }
    }

    @Override
    protected void onActivityResult(int pedido, int resultado, Intent dados) {
        super.onActivityResult(pedido, resultado, dados);
        if (pedido == PEDIDO_ARQUIVO && arquivoPendente != null) {
            arquivoPendente.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultado, dados));
            arquivoPendente = null;
        }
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
        public void onReceivedError(WebView v, WebResourceRequest req, android.webkit.WebResourceError erro) {
            if (!req.isForMainFrame()) return;
            String pagina = "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width'>"
                + "<body style='font:18px system-ui;padding:32px;color:#0f172a'><h1>Sem conexão</h1>"
                + "<p>Não foi possível abrir a plataforma Casa Nova. Confira a internet do tablet e toque em Tentar de novo.</p>"
                + "<p><a href='" + origem + inicio + "' style='font-size:20px'>Tentar de novo</a></p></body>";
            v.loadDataWithBaseURL(origem + "/", pagina, "text/html", "utf-8", origem + inicio);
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
            webView.goBack();
            return true;
        }
        return super.onKeyDown(tecla, evento);
    }
}
