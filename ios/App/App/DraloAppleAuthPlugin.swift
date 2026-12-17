import AuthenticationServices
import Capacitor

/// Hoja nativa de Sign in with Apple.
/// El nonce que llega ya es el hash SHA-256 que espera el token.
/// El token no se escribe en registros ni se envía a ningún sitio distinto de la web de Dralo.
@objc(DraloAppleAuthPlugin)
public class DraloAppleAuthPlugin: CAPPlugin, CAPBridgedPlugin, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    public let identifier = "DraloAppleAuthPlugin"
    public let jsName = "DraloAppleAuth"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "signIn", returnType: CAPPluginReturnPromise)
    ]

    private var pendingCall: CAPPluginCall?
    private var controller: ASAuthorizationController?

    @objc func signIn(_ call: CAPPluginCall) {
        guard DraloOrigin.authorize(call, bridge: bridge) else { return }
        guard pendingCall == nil else {
            call.reject("Ya hay un inicio de sesión con Apple en curso.", "busy")
            return
        }
        guard let nonce = call.getString("nonce"), !nonce.isEmpty else {
            call.reject("Falta el nonce.", "invalid_nonce")
            return
        }

        let request = ASAuthorizationAppleIDProvider().createRequest()
        request.requestedScopes = [.fullName, .email]
        request.nonce = nonce

        let next = ASAuthorizationController(authorizationRequests: [request])
        next.delegate = self
        next.presentationContextProvider = self
        pendingCall = call
        controller = next
        next.performRequests()
    }

    public func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        bridge?.webView?.window ?? ASPresentationAnchor()
    }

    public func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        let call = takeCall()
        guard let credential = authorization.credential as? ASAuthorizationAppleIDCredential,
              let tokenData = credential.identityToken,
              let identityToken = String(data: tokenData, encoding: .utf8),
              !identityToken.isEmpty else {
            call?.reject("Apple no devolvió la identidad.", "missing_token")
            return
        }

        var payload: [String: Any] = [
            "identityToken": identityToken,
            "user": credential.user
        ]
        if let email = credential.email, !email.isEmpty {
            payload["email"] = email
        }
        if let givenName = credential.fullName?.givenName, !givenName.isEmpty {
            payload["givenName"] = givenName
        }
        if let familyName = credential.fullName?.familyName, !familyName.isEmpty {
            payload["familyName"] = familyName
        }
        call?.resolve(payload)
    }

    public func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        let call = takeCall()
        let authError = error as? ASAuthorizationError
        if authError?.code == .canceled {
            call?.reject("Inicio cancelado.", "cancelled")
            return
        }
        if authError?.code == .notHandled || authError?.code == .unknown {
            call?.reject("No se pudo abrir Sign in with Apple.", "apple_unavailable")
            return
        }
        call?.reject("No se pudo iniciar sesión con Apple.", "apple_failed")
    }

    private func takeCall() -> CAPPluginCall? {
        let call = pendingCall
        pendingCall = nil
        controller = nil
        return call
    }
}
