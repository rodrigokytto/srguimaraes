import LocalAuthentication
import UIKit
import WebKit

final class MainViewController: UIViewController, WKNavigationDelegate, WKScriptMessageHandler, WKUIDelegate, WKDownloadDelegate {
    private let host = "casanova.kytto.com.br"
    private var targetURL: URL? {
        var endereco = URLComponents()
        endereco.scheme = "https"
        endereco.host = host
        endereco.path = "/cliente"
        endereco.queryItems = [URLQueryItem(name: "aba", value: "vistorias")]
        return endereco.url
    }
    private let identidade = "CasaNovaAppleApp/cliente/1.0.0"
    private lazy var webView = criarWebView()
    private let progresso = UIProgressView(progressViewStyle: .default)
    private let painelFalha = UIView()
    private let tituloFalha = UILabel()
    private let descricaoFalha = UILabel()
    private var enderecoRetentativa: URL?
    private var observacaoProgresso: NSKeyValueObservation?
    private var autenticando = false
    private var arquivosTemporarios: [ObjectIdentifier: URL] = [:]

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .systemBackground
        montarWebView()
        montarPainelFalha()
        carregar(targetURL)
    }

    private final class PonteFraca: NSObject, WKScriptMessageHandler {
        weak var controlador: MainViewController?

        init(_ controlador: MainViewController) {
            self.controlador = controlador
        }

        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
            controlador?.userContentController(controller, didReceive: message)
        }
    }

    private func criarWebView() -> WKWebView {
        let config = WKWebViewConfiguration()
        config.userContentController.add(PonteFraca(self), name: "casaNovaNative")
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.preferences.javaScriptCanOpenWindowsAutomatically = true

        return WKWebView(frame: .zero, configuration: config)
    }

    private func montarWebView() {
        webView.translatesAutoresizingMaskIntoConstraints = false
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.allowsBackForwardNavigationGestures = true
        view.addSubview(webView)

        progresso.translatesAutoresizingMaskIntoConstraints = false
        progresso.progressTintColor = UIColor(red: 0, green: 0.502, blue: 0.663, alpha: 1)
        progresso.accessibilityElementsHidden = true
        view.addSubview(progresso)
        let area = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            webView.topAnchor.constraint(equalTo: area.topAnchor),
            webView.bottomAnchor.constraint(equalTo: area.bottomAnchor),
            webView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            progresso.topAnchor.constraint(equalTo: area.topAnchor),
            progresso.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            progresso.trailingAnchor.constraint(equalTo: view.trailingAnchor),
        ])
        observacaoProgresso = webView.observe(\.estimatedProgress, options: [.new]) { [weak self] view, _ in
            self?.progresso.setProgress(Float(view.estimatedProgress), animated: true)
        }
    }

    private func montarPainelFalha() {
        tituloFalha.font = .preferredFont(forTextStyle: .title2)
        tituloFalha.accessibilityTraits.insert(.header)
        descricaoFalha.font = .preferredFont(forTextStyle: .body)
        descricaoFalha.textColor = .secondaryLabel
        for texto in [tituloFalha, descricaoFalha] {
            texto.textAlignment = .center
            texto.numberOfLines = 0
            texto.adjustsFontForContentSizeCategory = true
        }

        let tentar = UIButton(type: .system)
        tentar.setTitle("Tentar novamente", for: .normal)
        tentar.titleLabel?.font = .preferredFont(forTextStyle: .headline)
        tentar.addTarget(self, action: #selector(tentarNovamente), for: .touchUpInside)
        tentar.heightAnchor.constraint(greaterThanOrEqualToConstant: 44).isActive = true
        let itens = UIStackView(arrangedSubviews: [tituloFalha, descricaoFalha, tentar])
        itens.axis = .vertical
        itens.spacing = 12
        itens.translatesAutoresizingMaskIntoConstraints = false

        painelFalha.translatesAutoresizingMaskIntoConstraints = false
        painelFalha.backgroundColor = .systemBackground
        painelFalha.isHidden = true
        painelFalha.accessibilityViewIsModal = true
        painelFalha.addSubview(itens)
        view.addSubview(painelFalha)
        let area = view.safeAreaLayoutGuide
        let largura = itens.widthAnchor.constraint(equalTo: painelFalha.widthAnchor, constant: -48)
        largura.priority = .defaultHigh
        NSLayoutConstraint.activate([
            painelFalha.topAnchor.constraint(equalTo: area.topAnchor),
            painelFalha.bottomAnchor.constraint(equalTo: area.bottomAnchor),
            painelFalha.leadingAnchor.constraint(equalTo: area.leadingAnchor),
            painelFalha.trailingAnchor.constraint(equalTo: area.trailingAnchor),
            itens.centerXAnchor.constraint(equalTo: painelFalha.centerXAnchor),
            itens.centerYAnchor.constraint(equalTo: painelFalha.centerYAnchor),
            itens.leadingAnchor.constraint(greaterThanOrEqualTo: painelFalha.leadingAnchor, constant: 24),
            itens.trailingAnchor.constraint(lessThanOrEqualTo: painelFalha.trailingAnchor, constant: -24),
            itens.widthAnchor.constraint(lessThanOrEqualToConstant: 460),
            largura,
        ])
    }

    private func carregar(_ url: URL?) {
        guard let url else {
            exibirFalha(servidor: false)
            return
        }
        var request = URLRequest(url: url)
        request.setValue(identidade, forHTTPHeaderField: "X-Requested-With")
        webView.load(request)
    }

    @objc private func tentarNovamente() {
        carregar(enderecoRetentativa ?? targetURL)
    }

    private func exibirFalha(servidor: Bool) {
        tituloFalha.text = servidor ? "Plataforma indisponível" : "Não foi possível abrir a página"
        descricaoFalha.text = servidor
            ? "Aguarde um momento e tente novamente."
            : "Confira sua conexão e tente abrir esta página novamente."
        progresso.isHidden = true
        painelFalha.isHidden = false
        webView.accessibilityElementsHidden = true
        UIAccessibility.post(notification: .screenChanged, argument: tituloFalha)
    }

    private func eDaPlataforma(_ url: URL) -> Bool {
        url.scheme?.lowercased() == "https" && url.host?.lowercased() == host &&
            (url.port ?? 443) == 443 && url.user == nil && url.password == nil
    }

    private func eArquivoLocal(_ url: URL) -> Bool {
        return url.absoluteString.hasPrefix("blob:https://\(host)/")
    }

    private func abrirExterno(_ url: URL) {
        let destinos = ["https", "mailto", "tel", "maps", "whatsapp"]
        guard let esquema = url.scheme?.lowercased(), destinos.contains(esquema) else { return }
        UIApplication.shared.open(url)
    }

    func webView(
        _ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
        decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
        guard let url = action.request.url else {
            decisionHandler(.cancel)
            return
        }
        if action.targetFrame?.isMainFrame == false {
            decisionHandler(.allow)
            return
        }
        let met = action.request.httpMethod?.uppercased()
        if eDaPlataforma(url) || eArquivoLocal(url) {
            if eDaPlataforma(url) && action.targetFrame?.isMainFrame == true {
                enderecoRetentativa = met == "GET" ? url : targetURL
            }
            decisionHandler(.allow)
        } else {
            decisionHandler(.cancel)
            if action.sourceFrame.isMainFrame,
               let origem = action.sourceFrame.request.url, eDaPlataforma(origem) {
                abrirExterno(url)
            }
        }
    }

    func webView(
        _ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
        for action: WKNavigationAction, windowFeatures: WKWindowFeatures
    ) -> WKWebView? {
        guard action.targetFrame == nil, action.sourceFrame.isMainFrame,
              let origem = action.sourceFrame.request.url, eDaPlataforma(origem),
              let url = action.request.url else { return nil }
        if eDaPlataforma(url) || eArquivoLocal(url) {
            webView.load(action.request)
        } else {
            abrirExterno(url)
        }
        return nil
    }

    func webView(
        _ webView: WKWebView, decidePolicyFor response: WKNavigationResponse,
        decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void
    ) {
        if response.isForMainFrame, let http = response.response as? HTTPURLResponse {
            if http.statusCode >= 500 {
                decisionHandler(.cancel)
                exibirFalha(servidor: true)
                return
            }
            if let url = http.url, eDaPlataforma(url),
               http.value(forHTTPHeaderField: "Content-Disposition")?.lowercased().hasPrefix("attachment") == true {
                decisionHandler(.download)
                progresso.isHidden = true
                return
            }
        }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) {
        download.delegate = self
    }

    func download(
        _ download: WKDownload, decideDestinationUsing response: URLResponse,
        suggestedFilename: String, completionHandler: @escaping (URL?) -> Void
    ) {
        let nome = URL(fileURLWithPath: suggestedFilename).lastPathComponent
        let pasta = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
        do {
            try FileManager.default.createDirectory(at: pasta, withIntermediateDirectories: false)
            let destino = pasta.appendingPathComponent(nome.isEmpty || nome == "." || nome == ".." ? "Documento" : nome)
            arquivosTemporarios[ObjectIdentifier(download)] = destino
            completionHandler(destino)
        } catch {
            completionHandler(nil)
            avisarFalhaDownload()
        }
    }

    func downloadDidFinish(_ download: WKDownload) {
        guard let arquivo = arquivosTemporarios.removeValue(forKey: ObjectIdentifier(download)) else { return }
        if presentedViewController != nil {
            try? FileManager.default.removeItem(at: arquivo.deletingLastPathComponent())
            return
        }
        let acoes = UIActivityViewController(activityItems: [arquivo], applicationActivities: nil)
        acoes.popoverPresentationController?.sourceView = view
        acoes.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
        acoes.completionWithItemsHandler = { _, _, _, _ in
            try? FileManager.default.removeItem(at: arquivo.deletingLastPathComponent())
        }
        present(acoes, animated: true)
    }

    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        if let arquivo = arquivosTemporarios.removeValue(forKey: ObjectIdentifier(download)) {
            try? FileManager.default.removeItem(at: arquivo.deletingLastPathComponent())
        }
        avisarFalhaDownload()
    }

    private func avisarFalhaDownload() {
        guard presentedViewController == nil else { return }
        let aviso = UIAlertController(
            title: "Não foi possível baixar o documento",
            message: "Confira sua conexão e tente abrir o documento novamente.",
            preferredStyle: .alert
        )
        aviso.addAction(UIAlertAction(title: "OK", style: .default))
        present(aviso, animated: true)
    }

    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
        painelFalha.isHidden = true
        webView.accessibilityElementsHidden = false
        progresso.progress = 0
        progresso.isHidden = false
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        progresso.isHidden = true
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        tratarFalha(error)
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        tratarFalha(error)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        exibirFalha(servidor: false)
    }

    private func tratarFalha(_ error: Error) {
        let falha = error as NSError
        if falha.domain == NSURLErrorDomain && falha.code == NSURLErrorCancelled { return }
        if !painelFalha.isHidden { return }
        exibirFalha(servidor: false)
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "casaNovaNative", message.frameInfo.isMainFrame,
              let origem = message.frameInfo.request.url, eDaPlataforma(origem),
              let dict = message.body as? [String: Any], let acao = dict["action"] as? String else { return }
        switch acao {
        case "vibrate":
            UIImpactFeedbackGenerator(style: .medium).impactOccurred()
        case "biometricLogin":
            autenticar(origem: origem)
        default:
            break
        }
    }

    private func autenticar(origem: URL) {
        guard !autenticando else { return }
        let contexto = LAContext()
        guard contexto.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: nil) else {
            responderBiometria(false, origem: origem)
            return
        }
        autenticando = true
        contexto.evaluatePolicy(
            .deviceOwnerAuthenticationWithBiometrics, localizedReason: "Acesse sua conta Casa Nova com segurança"
        ) { [weak self] sucesso, _ in
            DispatchQueue.main.async {
                self?.autenticando = false
                self?.responderBiometria(sucesso, origem: origem)
            }
        }
    }

    private func responderBiometria(_ sucesso: Bool, origem: URL) {
        guard webView.url == origem else { return }
        let js = "window.dispatchEvent(new CustomEvent('biometricResult', { detail: { success: \(sucesso) } }));"
        webView.evaluateJavaScript(js, completionHandler: nil)
    }
}
