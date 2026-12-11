import 'package:flutter/material.dart';
import 'package:ruvi_core/ruvi_core.dart';

import 'pantallas/panel_colegio.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await iniciarSupabase();
  runApp(const RuviWeb());
}

/// Capa web: portada con acceso para estudiantes y panel del colegio.
class RuviWeb extends StatelessWidget {
  const RuviWeb({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Ruvi',
      debugShowCheckedModeBanner: false,
      theme: temaPara(Perfil.estudiante),
      home: const Portada(),
    );
  }
}

class Portada extends StatelessWidget {
  const Portada({super.key});

  @override
  Widget build(BuildContext context) {
    final p = paletaRuvi;
    return Scaffold(
      backgroundColor: p.fondo,
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 520),
            child: Column(
              children: [
                const BuhoConLuna(perfil: Perfil.estudiante, tamano: 240),
                const SizedBox(height: 16),
                const Text('Ruvi',
                    style: TextStyle(color: Colors.white, fontSize: 44, fontWeight: FontWeight.w700)),
                const SizedBox(height: 6),
                Text('La ruta escolar de tu hijo, en vivo', style: TextStyle(color: p.luna, fontSize: 16)),
                const SizedBox(height: 28),
                FilledButton(
                  style: FilledButton.styleFrom(backgroundColor: p.cuerpo),
                  onPressed: () async {
                    final ok = await pedirAcceso(context, Perfil.estudiante);
                    if (ok && context.mounted) {
                      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
                          content: Text('La vista del estudiante en la web llega en la siguiente fase.')));
                    }
                  },
                  child: const Text('Entrar como estudiante'),
                ),
                const SizedBox(height: 12),
                OutlinedButton(
                  style: OutlinedButton.styleFrom(
                    minimumSize: const Size.fromHeight(56),
                    foregroundColor: Colors.white,
                    side: BorderSide(color: p.luna),
                  ),
                  onPressed: () => Navigator.of(context)
                      .push(MaterialPageRoute<void>(builder: (_) => const PanelColegio())),
                  child: const Text('Panel del colegio'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
