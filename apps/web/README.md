# Ruvi web · ruta.educokrea.com

Web en **React** (Vite + TypeScript) conectada directamente a **Supabase**. Sirve para entrar y monitorear las rutas desde cualquier navegador.

| Quién entra | Adónde llega | Qué ve |
| --- | --- | --- |
| Coordinación / administrador (`coordinator`, `admin`) | `/colegio` | Mapa en vivo; rutas y paradas (clic en el mapa); estudiantes; cuentas con usuario y contraseña; carnets QR para imprimir; asistencia por día con descarga CSV; novedades |
| Familia (`parent`) | `/familia` | Autorización de datos la primera vez; su hijo: estado (subió, bajó, llegó), mapa con el bus en vivo, hora de llegada, aviso de "hoy no toma la ruta", historial de 30 días y el minijuego de Ruvi |
| Monitora (`monitor`) | `/kairu` | Aviso de que Kairu se usa desde el celular |

El rol sale de la tabla `profiles`. Las reglas de seguridad por fila (RLS) de `supabase/migrations/001_esquema_inicial.sql` deciden qué datos ve cada cuenta; la web no filtra por su cuenta.

Los usuarios son los mismos de la app del celular: `juan.perez` se convierte en `juan.perez@usuarios.ruvi.app` al iniciar sesión.

## Trabajar en tu computador

```bash
cd apps/web
npm install
cp .env.example .env.local   # pon la URL y la clave anon de Supabase
npm run dev                  # http://localhost:5173
```

Sin `.env.local` abre en **modo demostración**: el usuario `colegio` entra al panel, `familia` a la vista de la familia y `monitora` al aviso de Kairu, con cualquier contraseña. Lo que se crea en el panel (rutas, estudiantes, cuentas) se guarda mientras la pestaña esté abierta.

## Publicar en ruta.educokrea.com (Vercel)

La carpeta del proyecto en Vercel es siempre **`apps/web`**.

1. En Vercel: **Add New → Project** → importa el repo `Ruvi-Kairu`.
2. **Root Directory: `apps/web`** (Vercel lee `apps/web/vercel.json`: Vite, `npm run build`, salida `dist`).
   Si alguien lo deja en la raíz del repo, el `vercel.json` de la raíz igual compila `apps/web`.
3. **Environment Variables** (Production y Preview):
   `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (Supabase → Project Settings → API). Sin ellas sale en modo demostración.
4. **Settings → Domains** → agrega `ruta.educokrea.com`. En el DNS de educokrea.com crea el registro **CNAME** `ruta` → `cname.vercel-dns.com` (Vercel muestra el valor exacto). El HTTPS lo pone Vercel.
5. En Supabase → **Authentication → URL Configuration**: **Site URL** `https://ruta.educokrea.com` y agrégala en **Redirect URLs**.

Cada push a `main` publica una versión nueva. Las rutas como `/colegio` funcionan porque `vercel.json` manda todo a `index.html`.

## Estructura

```
src/lib/supabase.ts     Cliente de Supabase y modo demostración
src/lib/sesion.tsx      Inicio de sesión y perfil (rol)
src/lib/datos.ts        Consultas a las tablas (en vivo, familia, historial, minijuego)
src/lib/gestion.ts      Lo que arma el colegio: rutas, paradas, estudiantes, cuentas y carnets
src/lib/tiempoReal.ts   Actualización en vivo (Supabase Realtime)
src/lib/demo.ts         Datos de ejemplo
src/paginas/            Entrar, Colegio (panel), ColegioGestion, Familia, Juego, Kairu
src/componentes/        Búho, Escena (bosque y luna del ingreso), mapa (Leaflet + OpenStreetMap), autorización, tablas
```

Crear cuentas y emitir carnets usa las funciones del servidor de `supabase/functions` (ver `supabase/README.md`).
