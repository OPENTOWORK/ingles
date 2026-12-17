import Capacitor

class DraloBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        bridge?.registerPluginInstance(DraloAppleAuthPlugin())
        bridge?.registerPluginInstance(DraloStorePlugin())
    }
}
