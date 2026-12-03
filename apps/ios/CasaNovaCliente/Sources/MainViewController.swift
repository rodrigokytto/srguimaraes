import UIKit
import WebKit
import LocalAuthentication

class MainViewController: UIViewController, WKNavigationDelegate, WKScriptMessageHandler, WKUIDelegate {
    private var webView: WKWebView!
    private var progressBar: UIProgressView!
    private let targetURL = URL(string: "https://casanova.kytto.com.br/cliente?aba=vistorias")!

    override func viewDidLoad() {
        super.viewDidLoad()
        setupUI()
        setupWebView()
        loadApp()
    }

    private func setupUI() {
        view.backgroundColor = UIColor(red: 0.0, green: 0.502, blue: 0.663, alpha: 1.0) // #0080A9 Casa Nova
        
        progressBar = UIProgressView(progressViewStyle: .default)
        progressBar.translatesAutoresizingMaskIntoConstraints = false
        progressBar.progressTintColor = UIColor.white
        progressBar.trackTintColor = UIColor(red: 0.0, green: 0.373, blue: 0.494, alpha: 0.5)
        view.addSubview(progressBar)
        
        NSLayoutConstraint.activate([
            progressBar.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            progressBar.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            progressBar.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            progressBar.heightAnchor.constraint(equalToConstant: 3)
        ])
    }

    private func setupWebView() {
        let contentController = WKUserContentController()
        contentController.add(self, name: "casaNovaNative")

        let config = WKWebViewConfiguration()
        config.userContentController = contentController
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.preferences.javaScriptCanOpenWindowsAutomatically = true

        webView = WKWebView(frame: .zero, configuration: config)
        webView.translatesAutoresizingMaskIntoConstraints = false
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.allowsBackForwardNavigationGestures = true
        webView.scrollView.bounces = true
        webView.addObserver(self, forKeyPath: #keyPath(WKWebView.estimatedProgress), options: .new, context: nil)

        view.addSubview(webView)
        view.sendSubviewToBack(webView)

        NSLayoutConstraint.activate([
            webView.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            webView.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            webView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: view.trailingAnchor)
        ])
    }

    private func loadApp() {
        var request = URLRequest(url: targetURL)
        request.setValue("CasaNovaAppleApp/cliente/1.0.0", forHTTPHeaderField: "X-Requested-With")
        webView.load(request)
    }

    override func observeValue(
        forKeyPath keyPath: String?,
        of object: Any?,
        change: [NSKeyValueChangeKey : Any]?,
        context: UnsafeMutableRawPointer?
    ) {
        if keyPath == "estimatedProgress" {
            progressBar.progress = Float(webView.estimatedProgress)
            progressBar.isHidden = webView.estimatedProgress >= 1.0
        }
    }

    // MARK: - WKScriptMessageHandler
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "casaNovaNative", let dict = message.body as? [String: Any] else { return }
        
        let action = dict["action"] as? String ?? ""
        if action == "vibrate" {
            let generator = UIImpactFeedbackGenerator(style: .medium)
            generator.impactOccurred()
        } else if action == "biometricLogin" {
            authenticateWithBiometrics()
        }
    }

    private func authenticateWithBiometrics() {
        let context = LAContext()
        var error: NSError?
        if context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &error) {
            context.evaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, localizedReason: "Acesse sua conta Casa Nova com segurança") { success, _ in
                DispatchQueue.main.async {
                    let js = "window.dispatchEvent(new CustomEvent('biometricResult', { detail: { success: \(success) } }));"
                    self.webView.evaluateJavaScript(js, completionHandler: nil)
                }
            }
        }
    }

    deinit {
        webView.removeObserver(self, forKeyPath: #keyPath(WKWebView.estimatedProgress))
    }
}
