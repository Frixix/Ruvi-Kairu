import 'package:flutter/material.dart';
import 'package:ruvi_core/ruvi_core.dart';

/// Menú lateral (tres puntos a la izquierda) para cambiar de perfil.
class MenuPerfiles extends StatelessWidget {
  const MenuPerfiles({super.key, required this.actual, required this.alElegir});

  final Perfil actual;
  final ValueChanged<Perfil> alElegir;

  @override
  Widget build(BuildContext context) {
    return Drawer(
      child: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text('Perfiles', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w700)),
              const SizedBox(height: 4),
              const Text('Cada perfil entra con su propio usuario y clave'),
              const SizedBox(height: 16),
              _opcion(context, Perfil.estudiante, 'Estudiante · Ruvi', 'Solo ves la ruta de tu hijo'),
              const SizedBox(height: 10),
              _opcion(context, Perfil.conductor, 'Conductor · Kairu', 'Monitoras y conductores'),
              const Spacer(),
              ListTile(
                leading: const Icon(Icons.logout),
                title: const Text('Cerrar sesión'),
                onTap: () async {
                  Navigator.of(context).pop();
                  await cerrarSesion();
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _opcion(BuildContext context, Perfil perfil, String titulo, String detalle) {
    final p = perfil.paleta;
    final esActual = perfil == actual;
    return Material(
      color: p.claro,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: BorderSide(color: esActual ? p.cuerpo : Colors.black12, width: 2),
      ),
      child: ListTile(
        minVerticalPadding: 14,
        leading: CircleAvatar(radius: 7, backgroundColor: p.cuerpo),
        title: Text(titulo, style: TextStyle(color: p.tinta, fontWeight: FontWeight.w600)),
        subtitle: Text(detalle),
        trailing: Text(esActual ? 'Actual' : 'Con clave',
            style: TextStyle(color: p.ala, fontSize: 12, fontWeight: FontWeight.w600)),
        onTap: () {
          Navigator.of(context).pop();
          alElegir(perfil);
        },
      ),
    );
  }
}

/// Botón de tres puntos que abre el menú lateral.
class BotonMenu extends StatelessWidget {
  const BotonMenu({super.key});

  @override
  Widget build(BuildContext context) {
    return IconButton(
      tooltip: 'Más opciones',
      icon: const Icon(Icons.more_vert),
      onPressed: () => Scaffold.of(context).openDrawer(),
    );
  }
}

/// Botón fijo abajo con el búho del otro perfil (RF-26). Pide usuario y clave al tocarlo.
class BotonCambioPerfil extends StatelessWidget {
  const BotonCambioPerfil({super.key, required this.destino, required this.alPulsar});

  final Perfil destino;
  final VoidCallback alPulsar;

  @override
  Widget build(BuildContext context) {
    final p = destino.paleta;
    return FloatingActionButton.extended(
      heroTag: 'cambio-perfil',
      backgroundColor: destino == Perfil.conductor ? const Color(0xFF063B30) : p.fondo,
      foregroundColor: Colors.white,
      shape: const StadiumBorder(side: BorderSide(color: Colors.white, width: 2)),
      onPressed: alPulsar,
      icon: BuhoAnimado(perfil: destino, tamano: 36),
      label: Text('Cambiar a ${p.nombre}', style: const TextStyle(fontWeight: FontWeight.w700)),
      tooltip: destino == Perfil.conductor ? 'Cambiar al perfil de conductor' : 'Cambiar al perfil de estudiante',
    );
  }
}
