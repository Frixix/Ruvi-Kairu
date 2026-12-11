import 'package:supabase_flutter/supabase_flutter.dart';

import 'perfil.dart';

/// Datos de Supabase, que se pasan al compilar:
/// flutter build apk --dart-define=SUPABASE_URL=... --dart-define=SUPABASE_ANON_KEY=...
const _url = String.fromEnvironment('SUPABASE_URL');
const _anonKey = String.fromEnvironment('SUPABASE_ANON_KEY');

/// Sin datos de Supabase la app corre en modo demostración, con datos de ejemplo.
bool get modoDemostracion => _url.isEmpty || _anonKey.isEmpty;

Future<void> iniciarSupabase() async {
  if (modoDemostracion) return;
  await Supabase.initialize(url: _url, anonKey: _anonKey);
}

/// El colegio crea cada cuenta con un usuario corto (ej. juan.perez).
/// Supabase pide correo, así que el usuario se convierte en un correo interno.
String correoDeUsuario(String usuario) {
  final u = usuario.trim().toLowerCase();
  return u.contains('@') ? u : '$u@usuarios.ruvi.app';
}

class ErrorAcceso implements Exception {
  ErrorAcceso(this.mensaje);
  final String mensaje;
  @override
  String toString() => mensaje;
}

/// Inicia sesión con usuario y clave, y confirma que la cuenta tiene el perfil pedido.
/// Una cuenta de estudiante nunca puede entrar como conductor, y al revés.
Future<void> iniciarSesion({
  required String usuario,
  required String clave,
  required Perfil perfil,
}) async {
  if (usuario.trim().isEmpty || clave.isEmpty) {
    throw ErrorAcceso('Escribe tu usuario y tu contraseña.');
  }
  if (modoDemostracion) return;

  final cliente = Supabase.instance.client;
  try {
    final r = await cliente.auth.signInWithPassword(
      email: correoDeUsuario(usuario),
      password: clave,
    );
    final id = r.user?.id;
    if (id == null) throw ErrorAcceso('No pudimos iniciar sesión.');
    final fila = await cliente.from('profiles').select('role').eq('id', id).single();
    if (fila['role'] != perfil.rolBaseDatos) {
      await cliente.auth.signOut();
      throw ErrorAcceso('Esta cuenta no es de ${perfil.etiqueta}.');
    }
  } on AuthException {
    throw ErrorAcceso('Usuario o contraseña incorrectos.');
  }
}

Future<void> cerrarSesion() async {
  if (modoDemostracion) return;
  await Supabase.instance.client.auth.signOut();
}
