import Capacitor
import Foundation
import StoreKit

/// Hoja de pago de la App Store para las suscripciones de Dralo.
/// El servidor comprueba la transacción firmada antes de activar el plan.
@objc(DraloStorePlugin)
public class DraloStorePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "DraloStorePlugin"
    public let jsName = "DraloStore"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "purchase", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restore", returnType: CAPPluginReturnPromise),
    ]

    @objc func purchase(_ call: CAPPluginCall) {
        guard let productId = call.getString("productId"), !productId.isEmpty else {
            call.reject("Falta el plan.", "invalid")
            return
        }
        Task { @MainActor in
            do {
                let products = try await Product.products(for: [productId])
                guard let product = products.first else {
                    call.reject("Ese plan todavía no está en la App Store.", "unavailable")
                    return
                }
                let result = try await product.purchase()
                switch result {
                case .success(let verification):
                    let transaction = try Self.verified(verification)
                    await transaction.finish()
                    call.resolve(Self.payload(transaction, jws: verification.jwsRepresentation))
                case .userCancelled:
                    call.reject("Compra cancelada.", "cancelled")
                case .pending:
                    call.reject("El pago está pendiente de confirmación.", "pending")
                @unknown default:
                    call.reject("No se pudo completar el pago.", "failed")
                }
            } catch {
                call.reject("No se pudo abrir la pantalla de pago de Apple.", "failed")
            }
        }
    }

    @objc func restore(_ call: CAPPluginCall) {
        Task {
            var purchases: [[String: Any]] = []
            for await result in Transaction.currentEntitlements {
                guard case .verified(let transaction) = result else { continue }
                guard transaction.productType == .autoRenewable else { continue }
                purchases.append(Self.payload(transaction, jws: result.jwsRepresentation))
            }
            call.resolve(["purchases": purchases])
        }
    }

    private static func verified<T>(_ result: VerificationResult<T>) throws -> T {
        switch result {
        case .verified(let value):
            return value
        case .unverified:
            throw NSError(domain: "DraloStore", code: 1)
        }
    }

    private static func payload(_ transaction: Transaction, jws: String) -> [String: Any] {
        var item: [String: Any] = [
            "store": "apple",
            "productId": transaction.productID,
            "transactionId": String(transaction.id),
            "originalTransactionId": String(transaction.originalID),
            "signedTransaction": jws,
        ]
        if let expires = transaction.expirationDate {
            item["expiresAt"] = ISO8601DateFormatter().string(from: expires)
        }
        return item
    }
}
