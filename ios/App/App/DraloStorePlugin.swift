import Capacitor
import StoreKit

/// Compras de StoreKit 2. Los identificadores salen de `src/lib/store/products.js`.
/// La web envía `signedTransaction` al servidor, que es quien activa el plan.
@objc(DraloStorePlugin)
public class DraloStorePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "DraloStorePlugin"
    public let jsName = "DraloStore"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "purchase", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restore", returnType: CAPPluginReturnPromise)
    ]

    /// Mismos ids que `STORE_PRODUCTS` en la web. No añadir otros aquí.
    static let productIds: Set<String> = [
        "plus_monthly",
        "plus_yearly",
        "premium_monthly",
        "premium_yearly"
    ]

    @objc func purchase(_ call: CAPPluginCall) {
        guard DraloOrigin.authorize(call, bridge: bridge) else { return }
        guard let productId = call.getString("productId"), Self.productIds.contains(productId) else {
            call.reject("Ese producto no es un plan de Dralo.", "invalid_product")
            return
        }

        Task {
            do {
                let products = try await Product.products(for: [productId])
                guard let product = products.first else {
                    call.reject("Ese producto no está en la App Store.", "product_not_found")
                    return
                }
                let result = try await product.purchase()
                switch result {
                case .success(let verification):
                    let signedTransaction = verification.jwsRepresentation
                    let transaction = try Self.verified(verification)
                    await transaction.finish()
                    call.resolve([
                        "store": "apple",
                        "productId": transaction.productID,
                        "transactionId": String(transaction.id),
                        "signedTransaction": signedTransaction
                    ])
                case .userCancelled:
                    call.reject("Compra cancelada.", "cancelled")
                case .pending:
                    call.reject("La compra está pendiente de aprobación.", "pending")
                @unknown default:
                    call.reject("No se pudo completar la compra.", "unknown")
                }
            } catch {
                call.reject(Self.message(for: error), Self.code(for: error))
            }
        }
    }

    @objc func restore(_ call: CAPPluginCall) {
        guard DraloOrigin.authorize(call, bridge: bridge) else { return }

        Task {
            var purchases: [[String: Any]] = []
            for await result in Transaction.currentEntitlements {
                guard let transaction = try? Self.verified(result),
                      Self.productIds.contains(transaction.productID) else {
                    continue
                }
                purchases.append([
                    "store": "apple",
                    "productId": transaction.productID,
                    "transactionId": String(transaction.id),
                    "signedTransaction": result.jwsRepresentation
                ])
            }
            call.resolve(["purchases": purchases])
        }
    }

    private static func verified<T>(_ result: VerificationResult<T>) throws -> T {
        switch result {
        case .verified(let value):
            return value
        case .unverified:
            throw StoreError.unverified
        }
    }

    private static func code(for error: Error) -> String {
        if error is StoreError { return "unverified" }
        if error is URLError { return "offline" }
        let nsError = error as NSError
        if nsError.domain == NSURLErrorDomain { return "offline" }
        return "store_error"
    }

    private static func message(for error: Error) -> String {
        if code(for: error) == "offline" {
            return "Sin conexión. Inténtalo de nuevo."
        }
        if error is StoreError {
            return "La compra no está firmada por Apple."
        }
        return "No se pudo completar la compra."
    }

    private enum StoreError: Error {
        case unverified
    }
}
