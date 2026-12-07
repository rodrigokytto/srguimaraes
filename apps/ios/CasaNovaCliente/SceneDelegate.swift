import UIKit

final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(
        _ scene: UIScene,
        willConnectTo session: UISceneSession,
        options connectionOptions: UIScene.ConnectionOptions
    ) {
        guard let windowScene = scene as? UIWindowScene else { return }
        let janela = UIWindow(windowScene: windowScene)
        janela.rootViewController = MainViewController()
        window = janela
        janela.makeKeyAndVisible()
    }
}
