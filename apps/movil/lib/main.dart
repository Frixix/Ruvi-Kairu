import 'package:flutter/material.dart';
import 'package:ruvi_core/ruvi_core.dart';

import 'pantallas/entrada.dart';
import 'pantallas/inicio_conductor.dart';
import 'pantallas/inicio_estudiante.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await iniciarSupabase();
  runApp(const RuviApp());
}

/// Una sola app con dos perfiles: Ruvi (estudiante, morado) y Kairu (conductor, verde).
class RuviApp extends StatefulWidget {
  const RuviApp({super.key});

  @override
  State<RuviApp> createState() => _RuviAppState();
}

class _RuviAppState extends State<RuviApp> {
  Perfil _perfil = Perfil.estudiante;
  bool _enEntrada = true;
  final _navegador = GlobalKey<NavigatorState>();

  /// Cambiar de perfil siempre pide usuario y clave de la cuenta destino.
  Future<void> _cambiarPerfil(Perfil destino) async {
    final contexto = _navegador.currentContext;
    if (contexto == null || destino == _perfil) return;
    final ok = await pedirAcceso(contexto, destino);
    if (!ok) return;
    setState(() {
      _perfil = destino;
      _enEntrada = true;
    });
  }

  @override
  Widget build(BuildContext context) {
    final Widget pantalla;
    if (_enEntrada) {
      pantalla = PantallaEntrada(
        key: ValueKey(_perfil),
        perfil: _perfil,
        alTerminar: () => setState(() => _enEntrada = false),
      );
    } else if (_perfil == Perfil.estudiante) {
      pantalla = InicioEstudiante(alCambiarPerfil: _cambiarPerfil);
    } else {
      pantalla = InicioConductor(alCambiarPerfil: _cambiarPerfil);
    }
    return MaterialApp(
      title: 'Ruvi',
      debugShowCheckedModeBanner: false,
      navigatorKey: _navegador,
      theme: temaPara(_perfil),
      home: AnimatedSwitcher(duration: const Duration(milliseconds: 400), child: pantalla),
    );
  }
}
