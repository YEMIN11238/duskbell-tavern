import AppKit
import UniformTypeIdentifiers
import WebKit

private let gameName = "暮钟食堂"
private let storageKey = "WebGameStorageV1"
private let gameScheme = "duskbell"
private let gameHost = "game"

private final class GameResources: NSObject, WKURLSchemeHandler {
    private let directory: URL

    init(directory: URL) {
        self.directory = directory.resolvingSymlinksInPath().standardizedFileURL
    }

    func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
        guard let url = urlSchemeTask.request.url, url.host == gameHost,
              urlSchemeTask.request.httpMethod == "GET" else {
            urlSchemeTask.didFailWithError(URLError(.badURL))
            return
        }

        let requestedPath = url.path == "/" ? "index.html" : String(url.path.dropFirst())
        let resource = directory.appendingPathComponent(requestedPath)
            .resolvingSymlinksInPath().standardizedFileURL

        guard resource.path.hasPrefix(directory.path + "/"),
              let data = try? Data(contentsOf: resource),
              let response = HTTPURLResponse(
                url: url,
                statusCode: 200,
                httpVersion: "HTTP/1.1",
                headerFields: [
                    "Content-Type": Self.contentType(resource),
                    "Content-Length": String(data.count),
                    "Access-Control-Allow-Origin": "*"
                ]
              ) else {
            urlSchemeTask.didFailWithError(URLError(.fileDoesNotExist))
            return
        }

        urlSchemeTask.didReceive(response)
        urlSchemeTask.didReceive(data)
        urlSchemeTask.didFinish()
    }

    func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {}

    private static func contentType(_ resource: URL) -> String {
        switch resource.pathExtension.lowercased() {
        case "html": return "text/html; charset=utf-8"
        case "css": return "text/css; charset=utf-8"
        case "js", "mjs": return "text/javascript; charset=utf-8"
        case "json": return "application/json; charset=utf-8"
        case "wasm": return "application/wasm"
        default:
            return UTType(filenameExtension: resource.pathExtension)?.preferredMIMEType
                ?? "application/octet-stream"
        }
    }
}

private final class GameStorage: NSObject, WKScriptMessageHandler {
    func install(on controller: WKUserContentController) {
        let saved = UserDefaults.standard.dictionary(forKey: storageKey) as? [String: String] ?? [:]
        let savedJSON = (try? JSONSerialization.data(withJSONObject: saved)) ?? Data("{}".utf8)
        let initialValue = savedJSON.base64EncodedString()
        let script = """
        (() => {
          const bytes = Uint8Array.from(atob('\(initialValue)'), character => character.charCodeAt(0));
          const entries = new Map(Object.entries(JSON.parse(new TextDecoder().decode(bytes))));
          const persist = () => window.webkit.messageHandlers.gameStorage.postMessage(Object.fromEntries(entries));
          const storage = {
            get length() { return entries.size; },
            key(index) { return Array.from(entries.keys())[index] ?? null; },
            getItem(key) { return entries.get(String(key)) ?? null; },
            setItem(key, value) {
              entries.set(String(key), String(value));
              persist();
            },
            removeItem(key) {
              if (entries.delete(String(key))) persist();
            },
            clear() {
              if (!entries.size) return;
              entries.clear();
              persist();
            }
          };
          Object.defineProperty(window, 'localStorage', { value: Object.freeze(storage) });
        })();
        """
        controller.add(self, name: "gameStorage")
        controller.addUserScript(WKUserScript(source: script, injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let values = message.body as? [String: String] else { return }
        UserDefaults.standard.set(values, forKey: storageKey)
    }
}

private final class GameCommands: NSObject, WKScriptMessageHandler {
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let command = message.body as? String, command == "quit" else { return }
        NSApp.terminate(nil)
    }
}

final class GameApplication: NSObject, NSApplicationDelegate, WKNavigationDelegate {
    private var window: NSWindow?
    private let gameStorage = GameStorage()

    func applicationDidFinishLaunching(_ notification: Notification) {
        setupMenus()

        guard let resources = Bundle.main.resourceURL,
              let gameURL = URL(string: "\(gameScheme)://\(gameHost)/index.html") else {
            showStartupError()
            return
        }

        let config = WKWebViewConfiguration()
        config.mediaTypesRequiringUserActionForPlayback = []
        config.setURLSchemeHandler(GameResources(directory: resources.appendingPathComponent("Game")), forURLScheme: gameScheme)
        gameStorage.install(on: config.userContentController)
        config.userContentController.add(GameCommands(), name: "gameApp")

        let webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = self
        webView.underPageBackgroundColor = NSColor(srgbRed: 0.04, green: 0.035, blue: 0.08, alpha: 1)

        let visibleScreen = NSScreen.main?.visibleFrame.size ?? NSSize(width: 1280, height: 800)
        let width = min(1440, visibleScreen.width * 0.9, visibleScreen.height * 0.86 * 16 / 9)
        let window = NSWindow(
            contentRect: NSRect(x: 0, y: 0, width: width, height: width * 9 / 16),
            styleMask: [.titled, .closable, .miniaturizable, .resizable],
            backing: .buffered,
            defer: false
        )
        window.title = gameName
        window.contentAspectRatio = NSSize(width: 16, height: 9)
        window.contentMinSize = NSSize(width: 768, height: 432)
        window.collectionBehavior.insert(.fullScreenPrimary)
        window.contentView = webView
        window.center()
        self.window = window
        window.makeKeyAndOrderFront(nil)
        window.makeFirstResponder(webView)
        NSApp.activate(ignoringOtherApps: true)
        webView.load(URLRequest(url: gameURL))
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool {
        true
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        window?.makeFirstResponder(webView)
    }

    func webView(
        _ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error
    ) {
        if (error as? URLError)?.code != .cancelled {
            showStartupError()
        }
    }

    func webView(
        _ webView: WKWebView,
        decidePolicyFor navigationAction: WKNavigationAction,
        decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
        let url = navigationAction.request.url
        decisionHandler(url?.scheme == gameScheme && url?.host == gameHost ? .allow : .cancel)
    }

    private func showStartupError() {
        let alert = NSAlert()
        alert.messageText = "游戏无法启动"
        alert.informativeText = "应用内的游戏文件暂时无法读取。"
        alert.alertStyle = .critical
        alert.addButton(withTitle: "退出")
        alert.runModal()
        NSApp.terminate(nil)
    }

    @objc private func showControls(_ sender: NSMenuItem) {
        (window?.contentView as? WKWebView)?.evaluateJavaScript(
            "if (typeof openControls === 'function') openControls(); true;"
        )
    }

    private func setupMenus() {
        let bar = NSMenu()
        let appItem = NSMenuItem()
        let appMenu = NSMenu()
        appMenu.addItem(withTitle: "关于\(gameName)", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle: "退出\(gameName)", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        appItem.submenu = appMenu
        bar.addItem(appItem)

        let windowItem = NSMenuItem()
        let windowMenu = NSMenu(title: "窗口")
        windowMenu.addItem(withTitle: "最小化", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
        let fullScreen = windowMenu.addItem(withTitle: "切换全屏", action: #selector(NSWindow.toggleFullScreen(_:)), keyEquivalent: "f")
        fullScreen.keyEquivalentModifierMask = [.command, .control]
        windowItem.submenu = windowMenu
        bar.addItem(windowItem)

        let helpItem = NSMenuItem()
        let helpMenu = NSMenu(title: "帮助")
        let controlsItem = NSMenuItem(title: "怎么玩", action: #selector(showControls(_:)), keyEquivalent: "")
        controlsItem.target = self
        helpMenu.addItem(controlsItem)
        helpItem.submenu = helpMenu
        bar.addItem(helpItem)
        NSApp.mainMenu = bar
        NSApp.windowsMenu = windowMenu
        NSApp.helpMenu = helpMenu
    }
}

let application = NSApplication.shared
let delegate = GameApplication()
application.setActivationPolicy(.regular)
application.delegate = delegate
application.run()
