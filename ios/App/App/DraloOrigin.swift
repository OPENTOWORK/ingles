import Capacitor

enum DraloOrigin {
    static let hosts: Set<String> = ["www.dralo.es", "dralo.es"]

    static func authorize(_ call: CAPPluginCall, bridge: CAPBridgeProtocol?) -> Bool {
        let host = bridge?.webView?.url?.host?.lowercased() ?? ""
        if hosts.contains(host) {
            return true
        }
        call.reject("Origen no autorizado.", "unauthorized_origin")
        return false
    }
}
