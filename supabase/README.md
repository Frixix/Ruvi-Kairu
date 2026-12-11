# Supabase de Ruvi · Kairu

## Base de datos

Se aplican en orden, en **SQL Editor** o con `supabase db push`:

| Archivo | Qué hace |
| --- | --- |
| `migrations/001_esquema_inicial.sql` | 18 tablas, 60 reglas de seguridad por rol (RLS), tiempo real, limpieza de posiciones a los 90 días, mascota del minijuego |
| `migrations/002_usuarios_y_carnets.sql` | Usuario corto en el perfil (`juan.perez`); las cuentas solo se crean desde la función `cuentas` |

Las dos se probaron en PostgreSQL 16.

## Funciones del servidor

| Función | Quién la usa | Qué hace |
| --- | --- | --- |
| `cuentas` | Coordinación del colegio (panel web) | Crea cuentas de familia y monitora con usuario y contraseña, genera contraseñas nuevas y vincula estudiantes (RF-17, RF-25) |
| `carnets` | Coordinación del colegio (panel web) | Emite los QR de los carnets y revoca los anteriores; solo guarda el hash (RF-18, RF-23, RNF-05) |

Publicarlas (con la CLI de Supabase, desde la raíz del repo):

```bash
supabase link --project-ref <id-del-proyecto>
supabase functions deploy cuentas
supabase functions deploy carnets
```

Usan `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`, que Supabase les pone solo. La clave `service_role` **nunca** va en la web, en la app ni en GitHub.

Pendientes para Kairu (fase siguiente): `scan-qr` (valida el carnet al escanear), `notify` (avisos por Firebase) y el cálculo del tiempo de llegada.

## Primer coordinador

La primera cuenta de coordinación se crea a mano una sola vez:

1. **Authentication → Users → Add user**: correo `coordinacion@usuarios.ruvi.app` (o el usuario que quieran) y una contraseña.
2. En **SQL Editor**:

```sql
insert into schools (name, city) values ('Nombre del colegio', 'Ciudad') returning id;
insert into profiles (id, school_id, role, full_name, username)
values ('<id del usuario>', '<id del colegio>', 'coordinator', 'Coordinación de transporte', 'coordinacion');
```

Desde ahí la coordinación entra a ruta.educokrea.com con el usuario `coordinacion` y crea todo lo demás desde el panel.
