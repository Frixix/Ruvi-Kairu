import 'package:flutter/material.dart';
import 'package:ruvi_core/ruvi_core.dart';

import 'juego.dart';
import 'menu_perfiles.dart';

/// Inicio del perfil estudiante (Ruvi). Por ahora con datos de ejemplo;
/// en la siguiente fase se conecta a Supabase.
class InicioEstudiante extends StatelessWidget {
  const InicioEstudiante({super.key, required this.alCambiarPerfil});

  final ValueChanged<Perfil> alCambiarPerfil;

  @override
  Widget build(BuildContext context) {
    final p = paletaRuvi;
    const ambar = Color(0xFFFCD34D);
    return Scaffold(
      drawer: MenuPerfiles(actual: Perfil.estudiante, alElegir: alCambiarPerfil),
      appBar: AppBar(
        leading: const BotonMenu(),
        titleSpacing: 0,
        title: Row(children: [
          const BuhoAnimado(perfil: Perfil.estudiante, tamano: 36),
          const SizedBox(width: 8),
          Text(p.nombre, style: const TextStyle(fontWeight: FontWeight.w700)),
        ]),
      ),
      floatingActionButtonLocation: FloatingActionButtonLocation.centerFloat,
      floatingActionButton: BotonCambioPerfil(
        destino: Perfil.conductor,
        alPulsar: () => alCambiarPerfil(Perfil.conductor),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(20, 20, 20, 96),
        children: [
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(color: p.fondo, borderRadius: BorderRadius.circular(20)),
            child: const Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Ruta 3 · en camino', style: TextStyle(color: Color(0xFFDDD6FE), fontSize: 13)),
                SizedBox(height: 6),
                Text('Juan va en camino',
                    style: TextStyle(color: Colors.white, fontSize: 26, fontWeight: FontWeight.w700)),
                SizedBox(height: 6),
                Text('Subió a la ruta a las 6:42 a. m.', style: TextStyle(color: Color(0xFFEDE9FE))),
                SizedBox(height: 12),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text('Llega al colegio', style: TextStyle(color: Color(0xFFEDE9FE))),
                    Text('7:15 a. m.',
                        style: TextStyle(color: ambar, fontSize: 22, fontWeight: FontWeight.w700)),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          Container(
            height: 180,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: const Color(0xFFEFEBFA),
              borderRadius: BorderRadius.circular(20),
            ),
            child: const Text('Aquí va el mapa en vivo de la ruta'),
          ),
          const SizedBox(height: 14),
          Card(
            color: p.panza,
            child: ListTile(
              contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              leading: const BuhoAnimado(perfil: Perfil.estudiante, tamano: 48),
              title: const Text('Juega con Ruvi', style: TextStyle(fontWeight: FontWeight.w600)),
              subtitle: const Text('Dale galletas y míralo crecer'),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => Navigator.of(context)
                  .push(MaterialPageRoute<void>(builder: (_) => const PantallaJuego())),
            ),
          ),
          if (modoDemostracion)
            const Padding(
              padding: EdgeInsets.only(top: 16),
              child: Text('Modo demostración: datos de ejemplo.',
                  textAlign: TextAlign.center, style: TextStyle(fontSize: 12)),
            ),
        ],
      ),
    );
  }
}
