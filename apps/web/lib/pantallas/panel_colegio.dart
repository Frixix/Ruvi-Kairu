import 'package:flutter/material.dart';
import 'package:ruvi_core/ruvi_core.dart';

/// Panel del colegio (RF-16 a RF-21). Por ahora con datos de ejemplo.
class PanelColegio extends StatefulWidget {
  const PanelColegio({super.key});

  @override
  State<PanelColegio> createState() => _PanelColegioState();
}

class _PanelColegioState extends State<PanelColegio> {
  int _seccion = 0;

  static const _secciones = [
    (Icons.alt_route, 'Rutas'),
    (Icons.school, 'Estudiantes'),
    (Icons.fact_check, 'Asistencia'),
    (Icons.qr_code_2, 'Carnets QR'),
  ];

  @override
  Widget build(BuildContext context) {
    final ancho = MediaQuery.sizeOf(context).width;
    final contenido = Padding(
      padding: const EdgeInsets.all(24),
      child: _contenido(_seccion),
    );
    return Scaffold(
      appBar: AppBar(
        title: const Row(children: [
          BuhoAnimado(perfil: Perfil.estudiante, tamano: 36),
          SizedBox(width: 8),
          Text('Panel del colegio', style: TextStyle(fontWeight: FontWeight.w700)),
        ]),
      ),
      body: ancho >= 720
          ? Row(children: [
              NavigationRail(
                selectedIndex: _seccion,
                onDestinationSelected: (i) => setState(() => _seccion = i),
                labelType: NavigationRailLabelType.all,
                destinations: [
                  for (final s in _secciones)
                    NavigationRailDestination(icon: Icon(s.$1), label: Text(s.$2)),
                ],
              ),
              const VerticalDivider(width: 1),
              Expanded(child: contenido),
            ])
          : contenido,
      bottomNavigationBar: ancho >= 720
          ? null
          : NavigationBar(
              selectedIndex: _seccion,
              onDestinationSelected: (i) => setState(() => _seccion = i),
              destinations: [
                for (final s in _secciones) NavigationDestination(icon: Icon(s.$1), label: s.$2),
              ],
            ),
    );
  }

  Widget _contenido(int i) {
    switch (i) {
      case 0:
        return _Tabla(
          titulo: 'Rutas activas',
          columnas: const ['Ruta', 'Monitora', 'A bordo', 'Estado'],
          filas: const [
            ['Ruta 1', 'Carolina M.', '15 de 16', 'En camino'],
            ['Ruta 2', 'Luis F.', '0 de 14', 'Sin iniciar'],
            ['Ruta 3', 'Paola R.', '12 de 18', 'En camino'],
          ],
        );
      case 1:
        return _Tabla(
          titulo: 'Estudiantes',
          columnas: const ['Nombre', 'Grado', 'Ruta', 'Parada'],
          filas: const [
            ['Juan Pérez', '5.°', 'Ruta 3', 'Las Acacias'],
            ['Ana Gómez', '3.°', 'Ruta 3', 'El Prado'],
            ['Sofía Ruiz', '7.°', 'Ruta 1', 'Centro'],
          ],
        );
      case 2:
        return _Tabla(
          titulo: 'Asistencia de hoy',
          columnas: const ['Estudiante', 'Ruta', 'Subió', 'Llegó'],
          filas: const [
            ['Juan Pérez', 'Ruta 3', '6:42 a. m.', '—'],
            ['Ana Gómez', 'Ruta 3', '6:45 a. m.', '—'],
            ['Sofía Ruiz', 'Ruta 1', '6:30 a. m.', '7:05 a. m.'],
          ],
        );
      default:
        return const Center(
          child: Text('Aquí se generan e imprimen los QR de los carnets (siguiente fase).'),
        );
    }
  }
}

class _Tabla extends StatelessWidget {
  const _Tabla({required this.titulo, required this.columnas, required this.filas});

  final String titulo;
  final List<String> columnas;
  final List<List<String>> filas;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(titulo, style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w700)),
        if (modoDemostracion)
          const Padding(
            padding: EdgeInsets.only(top: 4),
            child: Text('Modo demostración: datos de ejemplo.', style: TextStyle(fontSize: 12)),
          ),
        const SizedBox(height: 16),
        Expanded(
          child: SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: SingleChildScrollView(
              child: DataTable(
                columns: [for (final c in columnas) DataColumn(label: Text(c))],
                rows: [
                  for (final f in filas) DataRow(cells: [for (final v in f) DataCell(Text(v))]),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }
}
