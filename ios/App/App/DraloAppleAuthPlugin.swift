import AuthenticationServices
import Capacitor
import Foundation
import UIKit

/// Sign in with Apple nativo. Devuelve el identityToken para Supabase (`signInWithIdToken`).
@objc(DraloAppleAuthPlugin)
public class DraloAppleAuthPlugin: CAPPlugin, CAPBridgedPlugin, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    public let identifier = "DraloAppleAuthPlugin"
    public let jsName = "DraloAppleAuth"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "authorize", returnType: CAPPluginReturnPromise),
    ]

    private var pendingCall: CAPPluginCall?

    @objc func authorize(_ call: CAPPluginCall) {
        if pendingCall != nil {
            call.reject("Ya hay un acceso con Apple en curso.", "busy")
            return
        }

        pendingCall = call

        let provider = ASAuthorizationAppleIDProvider()
        let request = provider.createRequest()
        request.requestedScopes = [.fullName, .email]
        if let nonce = call.getString("nonce"), !nonce.isEmpty {
            request.nonce = nonce
        }

        let controller = ASAuthorizationController(authorizationRequests: [request])
        controller.delegate = self
        controller.presentationContextProvider = self
        DispatchQueue.main.async {
            controller.performRequests()
        }
    }

    public func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        if let window = bridge?.webView?.window {
            return window
        }
        let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
        for scene in scenes {
            if let key = scene.windows.first(where: \.isKeyWindow) {
                return key
            }
            if let any = scene.windows.first {
                return any
            }
        }
        return UIWindow()
    }

    public func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        defer { pendingCall = nil }
        guard let call = pendingCall else { return }

        guard let credential = authorization.credential as? ASAuthorizationAppleIDCredential else {
            call.reject("Apple no devolvió una credencial válida.", "invalid")
            return
        }

        guard
            let tokenData = credential.identityToken,
            let identityToken = String(data: tokenData, encoding: .utf8),
            !identityToken.isEmpty
        else {
            call.reject("Apple no devolvió el token de identidad.", "missing_token")
            return
        }

        var payload: [String: Any] = [
            "identityToken": identityToken,
            "user": credential.user,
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
        if let codeData = credential.authorizationCode,
           let authorizationCode = String(data: codeData, encoding: .utf8),
           !authorizationCode.isEmpty {
            payload["authorizationCode"] = authorizationCode
        }

        call.resolve(payload)
    }

    public func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        defer { pendingCall = nil }
        guard let call = pendingCall else { return }

        let nsError = error as NSError
        if nsError.domain == ASAuthorizationError.errorDomain,
           nsError.code == ASAuthorizationError.canceled.rawValue {
            call.reject("Acceso con Apple cancelado.", "cancelled")
            return
        }

        call.reject("No se pudo completar el acceso con Apple.", "failed", error)
    }
}
