# Las tres capas de Ruvi

Ruvi tiene tres capas. Las dos del celular comparten el código Flutter de `packages/ruvi_core`. La web está hecha en React y comparte con ellas la base de datos de Supabase (mismas cuentas, mismas reglas de seguridad) y los colores de los búhos.

| Capa | Carpeta | Estado | Cómo se entrega |
| --- | --- | --- | --- |
| **Celular Android** | `apps/movil` | En desarrollo (prioridad) | APK que compila GitHub Actions; se instala con Firebase App Distribution |
| **iPhone** | `apps/movil` (mismo código) | Pendiente | Se compila desde la misma app cuando haya cuenta de Apple Developer (USD 99 al año) |
| **Web** | `apps/web` (React) | En desarrollo (prioridad) | Vercel (carpeta raíz `apps/web`) publica cada push a `main` en https://ruta.educokrea.com (ver `apps/web/README.md`) |

## Por qué Android e iPhone comparten carpeta

Flutter genera la app de Android y la de iPhone desde el mismo código. Separarlas en dos carpetas obligaría a escribir y corregir todo dos veces. La capa iPhone existe desde ya: el día que se active, solo se agrega la plataforma iOS (`flutter create --platforms=ios .`) y se compila en un runner de macOS.

## Qué hace cada capa

- **Celular (Ruvi y Kairu):** entrada con el búho y la luna, perfil estudiante (ruta del hijo, minijuego) y perfil conductor (escanear carnet, GPS). Cambiar de perfil pide usuario y clave.
- **Web (ruta.educokrea.com):** entrada con usuario y clave. El colegio ve el mapa en vivo de las rutas, estudiantes, asistencia y novedades; la familia ve a su hijo y el bus en vivo (sirve a las familias con iPhone mientras no haya app). Los carnets QR quedan para la siguiente fase.

## Cómo descargar lo que compila GitHub

1. En el repo, abre la pestaña **Actions** y entra a la última ejecución de **Compilar Ruvi** con chulo verde.
2. Abajo, en **Artifacts**, descarga **ruvi-android-apk** (la app del celular) o **ruvi-web** (la web).
3. La APK viene en un .zip: descomprímelo e instala `app-release.apk` en el Android (permite "instalar apps de origen desconocido").

## Modo demostración

Si el repo no tiene los secretos `SUPABASE_URL` y `SUPABASE_ANON_KEY` (Settings → Secrets and variables → Actions), la app y la web se compilan en modo demostración: cualquier usuario y clave entran y se ven datos de ejemplo (en la web, el usuario `colegio` abre el panel y `familia` la vista de la familia). Sirve para mostrársela al rector antes de conectar la base de datos.
