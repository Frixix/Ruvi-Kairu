# Especificación técnica (resumen)

La especificación completa y editable está en el documento compartido "Ruvi · Kairu: especificación técnica en cascada": https://claude.ai/artifact/XFBtGkhhwncjHDKwMyLcEc

## Alcance de la versión 1

Piloto: 1 colegio, 2 a 4 rutas, app Android, versión web para padres con iPhone y panel del colegio.

| Fase | Entregable | Criterio de salida |
| --- | --- | --- |
| 1. Requisitos | Especificación firmada | El rector y el equipo firman el alcance |
| 2. Diseño | Arquitectura, modelo de datos, pantallas | Modelo de datos y reglas de seguridad cerrados |
| 3. Implementación | Base de datos, app (Ruvi + Kairu), panel | Requisitos funcionales construidos |
| 4. Pruebas | Casos de prueba y prueba en seco | Cero errores críticos |
| 5. Despliegue | APK por Firebase App Distribution, web publicada | Todos los usuarios del piloto entran |
| 6. Mantenimiento | Piloto de 6 semanas y reporte | Fin del piloto |

## Reglas clave

- Una sola app con dos perfiles; cambiar de perfil siempre pide usuario y contraseña de la cuenta destino.
- El perfil conductor solo abre si la cuenta tiene ese rol en la base de datos.
- Cada cuenta de estudiante ve la ubicación y los datos de un solo niño.
- Cero anuncios y cero compras.

## Versión 2 (pendiente)

- Sala de búhos por curso (apodos, sin chat, accesorios que se ganan).
- Cloudflare R2 para archivos.
- Publicación en Play Store y App Store.
