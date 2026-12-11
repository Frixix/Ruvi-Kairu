import 'package:flutter/material.dart';
import 'package:ruvi_core/ruvi_core.dart';

/// Entrada: el búho delante de la luna. Al tocarlo aparece la ruta,
/// el búho la sigue con los ojos y al llegar abre la app.
class PantallaEntrada extends StatefulWidget {
  const PantallaEntrada({super.key, required this.perfil, required this.alTerminar});

  final Perfil perfil;
  final VoidCallback alTerminar;

  @override
  State<PantallaEntrada> createState() => _PantallaEntradaState();
}

class _PantallaEntradaState extends State<PantallaEntrada> with SingleTickerProviderStateMixin {
  late final AnimationController _ruta =
      AnimationController(vsync: this, duration: const Duration(milliseconds: 2600))
        ..addStatusListener((s) {
          if (s == AnimationStatus.completed) widget.alTerminar();
        });
  bool _cargando = false;

  @override
  void dispose() {
    _ruta.dispose();
    super.dispose();
  }

  void _entrar() {
    if (_cargando) return;
    setState(() => _cargando = true);
    _ruta.forward();
  }

  @override
  Widget build(BuildContext context) {
    final p = widget.perfil.paleta;
    return Scaffold(
      backgroundColor: p.fondo,
      body: SafeArea(
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: _entrar,
          child: AnimatedBuilder(
            animation: _ruta,
            builder: (context, _) {
              final avance = Curves.easeInOut.transform(_ruta.value);
              return Column(
                children: [
                  const Spacer(flex: 2),
                  Semantics(
                    button: true,
                    label: 'Entrar a ${p.nombre}',
                    child: BuhoConLuna(perfil: widget.perfil, seguir: _cargando ? avance : null),
                  ),
                  const SizedBox(height: 16),
                  Text(p.nombre,
                      style: const TextStyle(
                          color: Colors.white, fontSize: 44, fontWeight: FontWeight.w700)),
                  const Spacer(),
                  AnimatedOpacity(
                    opacity: _cargando ? 1 : 0,
                    duration: const Duration(milliseconds: 300),
                    child: _Ruta(avance: avance, colorTexto: p.luna),
                  ),
                  const SizedBox(height: 24),
                  AnimatedOpacity(
                    opacity: _cargando ? 0 : 1,
                    duration: const Duration(milliseconds: 300),
                    child: Text('Toca el búho para entrar', style: TextStyle(color: p.luna, fontSize: 15)),
                  ),
                  const Spacer(),
                ],
              );
            },
          ),
        ),
      ),
    );
  }
}

class _Ruta extends StatelessWidget {
  const _Ruta({required this.avance, required this.colorTexto});
  final double avance;
  final Color colorTexto;

  @override
  Widget build(BuildContext context) {
    const ambar = Color(0xFFF59E0B);
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 40),
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text('Casa', style: TextStyle(color: colorTexto, fontSize: 13)),
              Text('Colegio', style: TextStyle(color: colorTexto, fontSize: 13)),
            ],
          ),
          const SizedBox(height: 12),
          LayoutBuilder(builder: (context, c) {
            return SizedBox(
              height: 28,
              child: Stack(
                alignment: Alignment.centerLeft,
                children: [
                  Container(
                    height: 10,
                    decoration: BoxDecoration(
                        color: Colors.white24, borderRadius: BorderRadius.circular(5)),
                  ),
                  Container(
                    height: 10,
                    width: c.maxWidth * avance,
                    decoration: BoxDecoration(color: ambar, borderRadius: BorderRadius.circular(5)),
                  ),
                  Positioned(
                    left: (c.maxWidth - 28) * avance,
                    child: Container(
                      width: 28,
                      height: 28,
                      decoration: BoxDecoration(
                        color: ambar,
                        shape: BoxShape.circle,
                        border: Border.all(color: Colors.white, width: 3),
                      ),
                    ),
                  ),
                ],
              ),
            );
          }),
          const SizedBox(height: 16),
          const Text('Cargando tu ruta…', style: TextStyle(color: Colors.white, fontSize: 14)),
        ],
      ),
    );
  }
}
