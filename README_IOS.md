# Dralo Academy para iOS

La app nativa abre https://www.dralo.es en un WebView. El proyecto de Xcode está en `ios/` y no entra en el build de Next.js ni en Vercel.

No es la compilación que Apple ya tiene en revisión. Es una reconstrucción, porque el código de aquella app no estaba en este ordenador. Hay que firmarla en un Mac y subir una build nueva. La ficha de App Store Connect sigue siendo la de Dralo Academy, con el Bundle ID `es.dralo.academy`.

## Arquitectura

Capacitor 9 inyecta `window.Capacitor` con `nativePromise`, `addListener` e `isPluginAvailable`. La web ya llamaba a ese puente para Google y para la tienda. Esta app usa la misma versión y los mismos nombres.

| Función | Contrato que ya usaba la web |
|---|---|
| Navegador del sistema | `nativePromise('Browser', 'open', { url })` y `nativePromise('Browser', 'close', {})` |
| Vuelta desde Google | esquema `dralo://auth/callback`. El plugin `App` avisa con `appUrlOpen` y `getLaunchUrl` devuelve `{ url }` |
| Compras | `nativePromise('DraloStore', 'purchase', { productId, currentPurchaseToken })` |
| Restaurar | `nativePromise('DraloStore', 'restore')` → `{ purchases: [...] }` |
| Apple | `nativePromise('DraloAppleAuth', 'signIn', { nonce })` |

El agente de usuario lleva `DraloApp`, que es lo que la web usa para saber que está dentro de la app.

La sesión de correo, Google y Apple la guarda el cliente de Supabase dentro del WebView. No se añaden tokens a la URL. El inicio con Apple usa `signInWithIdToken` con el proveedor `apple`. El nonce crudo se queda en la web y a Apple solo se le envía su hash SHA-256. La hoja de Apple pide nombre y correo, así que el usuario puede ocultar el correo. El nombre, si Apple lo entrega, se guarda en el perfil con el mismo flujo que ya existe.

El botón «Continuar con Apple» solo se pinta si `getPlatform()` es `ios` y `isPluginAvailable('DraloAppleAuth')` es verdadero. En la web, en Safari, en Chrome y en Android no aparece.

El puente nativo solo responde si la página abierta es `www.dralo.es` o `dralo.es`. Las compras no activan el plan en el teléfono: la web envía la transacción firmada de StoreKit 2 a `/api/store/subscription`, y el servidor la comprueba antes de conceder nada.

## Identificadores que salen del código de la web

Productos, los mismos en App Store Connect y en `src/lib/store/products.js`:

- `plus_monthly`
- `plus_yearly`
- `premium_monthly`
- `premium_yearly`

`currentPurchaseToken` lo usa Google para cambiar de plan. En Apple se ignora: el cambio de plan lo hace el grupo de suscripción.

No está en este repositorio, y hay que comprobarlo en App Store Connect antes de subir la build:

- que esos cuatro productos existan con esos ids exactos
- que estén en el mismo grupo de suscripción
- que el Bundle ID `es.dralo.academy` sea el de la app ya creada, no uno nuevo
- que la build que suba Codemagic no esté ya usada. El proyecto trae la 10, y el workflow la sube si TestFlight ya va por delante

## Dependencias

Dentro de `ios/package.json`, sin tocar las dependencias de la web:

- `@capacitor/core` y `@capacitor/ios` 9.2.0
- `@capacitor/app`, `@capacitor/browser` y `@capacitor/splash-screen` 9.0.2

Hacen falta Xcode 16 o posterior, una cuenta de Apple Developer con acceso a Dralo Academy, y Node para instalar esas dependencias. Compilar y firmar solo se puede hacer en macOS.

## Abrirlo en Xcode

En el Mac, dentro de esta carpeta del repositorio:

```bash
cd ios
npm ci
open App/App.xcodeproj
```

`npm ci` tiene que ejecutarse antes de abrir Xcode. El proyecto compila los plugins desde `ios/node_modules`.

Al abrir el proyecto, Xcode resuelve el paquete local `ios/App/CapApp-SPM`, que apunta a `@capacitor/ios`.

El destino debe ser un iPhone o un iPad, o «Any iOS Device» para archivar. El Bundle ID que debe verse en Signing es `es.dralo.academy`. La versión de tienda es 1.0.0 y la build de partida es 10.

## Firmarlo

1. En Xcode, selecciona el target **App**.
2. En **Signing & Capabilities**, marca **Automatically manage signing**.
3. Elige el equipo que es dueño de `es.dralo.academy`.
4. Comprueba que la capacidad **Sign in with Apple** aparece. El archivo `ios/App/App/App.entitlements` ya la declara.
5. No crees otro identificador. Si Xcode ofrece registrar un App ID nuevo, cancela y elige el existente.

No hace falta una clave secreta de OAuth en Supabase. El Client ID `es.dralo.academy` basta para `signInWithIdToken`.

## Codemagic

El workflow `ios-app-store` está en `codemagic.yaml`. En Codemagic hay que tener la integración de App Store Connect llamada `dralo`, y el perfil de distribución de `es.dralo.academy` tiene que incluir Sign in with Apple.

Ese workflow instala las dependencias dentro de `ios/` con `npm ci`. No ejecuta `npx cap sync`, porque reharía el proyecto y perdería el puente de Apple y el de la tienda. Calcula la siguiente build de TestFlight y, si esa cifra es menor que 10, usa 10. La versión de tienda que escribe es 1.0.0, la de la ficha que Apple rechazó. Firma con los perfiles ya guardados en Codemagic y envía el IPA a TestFlight. No envía la ficha a revisión.

## Generar una build a mano

1. Elige el scheme **App** y el destino **Any iOS Device (arm64)**.
2. Menú **Product → Archive**.
3. En el Organizer, **Distribute App → App Store Connect → Upload**.

El icono de 1024 px sale del icono de 512 px de la web, ampliado. Antes de enviarla a revisión, sustitúyelo por el icono definitivo en `ios/App/App/Assets.xcassets/AppIcon.appiconset` si Apple lo rechaza por resolución.

## Probarla con TestFlight

1. Cuando la build termine de procesarse en App Store Connect, ábrela en **TestFlight**.
2. Añade un grupo interno y acepta la build.
3. Instálala en un iPhone y en un iPad con la app TestFlight.

Qué hay que probar en el dispositivo:

- La web carga y, sin red, aparece la página de reintento.
- El correo y la contraseña entran y la sesión sigue al cerrar la app.
- Google abre el navegador del sistema y vuelve con `dralo://auth/callback`.
- El botón de Apple se ve al mismo tamaño que el de Google, la hoja del sistema permite ocultar el correo, y una cuenta nueva y otra ya existente entran sin pasar el token por la URL.
- Cancelar la hoja de Apple no muestra un error.
- Comprar `plus_monthly` o el producto que esté activo, y restaurar compras. El plan solo cambia si el servidor acepta la transacción firmada.

## Enviarla a revisión

En la ficha ya existente de Dralo Academy, elige la build nueva de la versión 1.0.0. En las notas para el revisor indica que Sign in with Apple está en la pantalla de acceso, debajo de Google, y que la app no usa seguimiento. El botón de Apple solo aparece cuando esta web está publicada y la build incluye el puente `DraloAppleAuth`.
