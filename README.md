# Ruvi · Kairu

App de monitoreo de rutas escolares de **Frixmoon**. Una sola app con dos perfiles:

| Perfil | Búho | Para quién | Qué hace |
| --- | --- | --- | --- |
| **Ruvi** (estudiante) | Morado | Familias y estudiantes | Avisos de subida y bajada, mapa de la ruta, hora estimada de llegada, minijuego sin anuncios |
| **Kairu** (conductor) | Verde | Monitoras y conductores | Escanear el QR del carnet, enviar GPS, reportar novedades |

Cada estudiante y cada conductor tiene su propio usuario y contraseña. Cada cuenta de estudiante ve solo a su hijo.

## Metodología

Cascada. Fases: requisitos → diseño → implementación → pruebas → despliegue → mantenimiento. Ver [`docs/especificacion.md`](docs/especificacion.md).

## Estructura

Tres capas sobre la misma base de datos (detalle en [`docs/capas.md`](docs/capas.md)):

```
apps/movil/            Celular: Android ahora, iPhone con el mismo código después
apps/web/              Web en React: https://ruta.educokrea.com (panel del colegio y familias)
packages/ruvi_core/    Código compartido del celular: perfiles, colores, búhos, acceso a Supabase
supabase/migrations/   Esquema de base de datos (PostgreSQL + RLS)
docs/                  Especificación, capas y decisiones
.github/workflows/     GitHub compila la APK y la web en cada cambio
```

**Descargar la app:** pestaña **Actions** → última ejecución de *Compilar Ruvi* → **Artifacts** → `ruvi-android-apk` o `ruvi-web`.

## Tecnología

- **App:** Flutter (Android primero, iPhone después).
- **Web:** React + Vite, conectada directo a Supabase, publicada en https://ruta.educokrea.com.
- **Backend:** Supabase (Auth, PostgreSQL con seguridad por fila, Realtime, Edge Functions, Storage).
- **Notificaciones:** Firebase Cloud Messaging.
- **Tiempo de llegada:** Google Routes API.
- **Almacenamiento de archivos:** Supabase Storage (Cloudflare R2 en la versión 2).

## Base de datos

`supabase/migrations/001_esquema_inicial.sql` crea 18 tablas y 60 reglas de seguridad por fila. Probado en PostgreSQL 16:

- un estudiante solo ve sus propios datos y la ruta de su hijo;
- una monitora no puede iniciar una ruta que no es suya;
- un estudiante no puede alimentar la mascota de otro (máximo 10 galletas al día).

Para aplicarla: en el panel de Supabase abre **SQL Editor**, pega el archivo y ejecútalo, o usa `supabase db push` con la CLI.
