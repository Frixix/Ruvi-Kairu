import 'package:flutter/material.dart';
import 'package:ruvi_core/ruvi_core.dart';

import 'menu_perfiles.dart';

/// Inicio del perfil conductor (Kairu). Por ahora con datos de ejemplo;
/// el escáner de QR y el GPS llegan en la siguiente fase.
class InicioConductor extends StatelessWidget {
  const InicioConductor({super.key, required this.alCambiarPerfil});

  final ValueChanged<Perfil> alCambiarPerfil;

  static const _ejemplo = [
    ('Juan Pérez', 'Subió 6:42', Color(0xFFD1FAE5), Color(0xFF065F46)),
    ('Ana Gómez', 'Subió 6:45', Color(0xFFD1FAE5), Color(0xFF065F46)),
    ('Sofía Ruiz', 'Pendiente', Color(0xFFFEF3C7), Color(0xFF78350F)),
    ('Mateo Díaz', 'No abordó', Color(0xFFE5E7EB), Color(0xFF374151)),
  ];

  @override
  Widget build(BuildContext context) {
    final p = paletaKairu;
    return Scaffold(
      drawer: MenuPerfiles(actual: Perfil.conductor, alElegir: alCambiarPerfil),
      appBar: AppBar(
        leading: const BotonMenu(),
        titleSpacing: 0,
        title: Row(children: [
          const BuhoAnimado(perfil: Perfil.conductor, tamano: 36),
          const SizedBox(width: 8),
          Text(p.nombre, style: const TextStyle(fontWeight: FontWeight.w700)),
          const SizedBox(width: 8),
          const Text('· Ruta 3', style: TextStyle(fontSize: 14)),
        ]),
      ),
      floatingActionButtonLocation: FloatingActionButtonLocation.centerFloat,
      floatingActionButton: BotonCambioPerfil(
        destino: Perfil.estudiante,
        alPulsar: () => alCambiarPerfil(Perfil.estudiante),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(20, 20, 20, 96),
        children: [
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(color: const Color(0xFF063B30), borderRadius: BorderRadius.circular(20)),
            child: const Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Recorrido en curso · GPS activo', style: TextStyle(color: Color(0xFFD1FAE5), fontSize: 13)),
                SizedBox(height: 6),
                Text('12 de 18 a bordo',
                    style: TextStyle(color: Colors.white, fontSize: 28, fontWeight: FontWeight.w700)),
                SizedBox(height: 6),
                Text('Próxima parada: Parada 5 · Las Acacias', style: TextStyle(color: Color(0xFFECFDF5))),
              ],
            ),
          ),
          const SizedBox(height: 14),
          FilledButton.icon(
            style: FilledButton.styleFrom(
              backgroundColor: const Color(0xFFF59E0B),
              foregroundColor: p.tinta,
              minimumSize: const Size.fromHeight(64),
            ),
            onPressed: () => ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(content: Text('El escáner de carnets llega en la siguiente fase.')),
            ),
            icon: const Icon(Icons.qr_code_scanner),
            label: const Text('Escanear carnet'),
          ),
          const SizedBox(height: 14),
          Card(
            child: Column(
              children: [
                for (final e in _ejemplo)
                  ListTile(
                    title: Text(e.$1),
                    trailing: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(color: e.$3, borderRadius: BorderRadius.circular(999)),
                      child: Text(e.$2,
                          style: TextStyle(color: e.$4, fontSize: 12, fontWeight: FontWeight.w600)),
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          Row(children: [
            Expanded(
              child: OutlinedButton(
                style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(48)),
                onPressed: () {},
                child: const Text('Reportar novedad'),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: FilledButton(
                style: FilledButton.styleFrom(
                  backgroundColor: const Color(0xFF063B30),
                  minimumSize: const Size.fromHeight(48),
                ),
                onPressed: () {},
                child: const Text('Finalizar ruta'),
              ),
            ),
          ]),
        ],
      ),
    );
  }
}
