import 'package:flutter/material.dart';
import 'package:ruvi_core/ruvi_core.dart';

/// Minijuego: darle galletas a Ruvi. Cada 5 galletas sube de nivel y crece.
/// Máximo 10 galletas al día. Sin anuncios y sin compras.
/// Por ahora el progreso vive en el celular; en la siguiente fase usa `feed_pet` en Supabase.
class PantallaJuego extends StatefulWidget {
  const PantallaJuego({super.key});

  @override
  State<PantallaJuego> createState() => _PantallaJuegoState();
}

class _PantallaJuegoState extends State<PantallaJuego> {
  static const galletasPorDia = 10;
  static const galletasPorNivel = 5;

  int _xp = 0;
  int _galletas = galletasPorDia;
  bool _comiendo = false;

  int get _nivel => _xp ~/ galletasPorNivel + 1;
  int get _enNivel => _xp % galletasPorNivel;

  Future<void> _darGalleta() async {
    if (_galletas == 0) return;
    setState(() {
      _galletas--;
      _xp++;
      _comiendo = true;
    });
    await Future<void>.delayed(const Duration(milliseconds: 600));
    if (mounted) setState(() => _comiendo = false);
  }

  String get _mensaje {
    if (_galletas == 0) return '¡Ruvi está lleno!';
    if (_comiendo) return '¡Ñam, gracias!';
    if (_enNivel == 0 && _xp > 0) return '¡Ruvi creció!';
    return 'Ruvi tiene hambre';
  }

  @override
  Widget build(BuildContext context) {
    final p = paletaRuvi;
    final escala = (0.7 + (_nivel - 1) * 0.1).clamp(0.7, 1.15).toDouble();
    return Scaffold(
      appBar: AppBar(
        title: const Text('Juega con Ruvi'),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 16),
            child: Chip(label: Text('Nivel $_nivel')),
          ),
        ],
      ),
      body: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          children: [
            Text(_mensaje, style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w700)),
            const SizedBox(height: 16),
            Container(
              width: 280,
              height: 280,
              decoration: BoxDecoration(color: p.panza, shape: BoxShape.circle),
              alignment: Alignment.center,
              child: AnimatedScale(
                scale: escala,
                duration: const Duration(milliseconds: 500),
                curve: Curves.elasticOut,
                child: AnimatedSlide(
                  offset: _comiendo ? const Offset(0, -0.06) : Offset.zero,
                  duration: const Duration(milliseconds: 200),
                  child: const BuhoAnimado(perfil: Perfil.estudiante, tamano: 200),
                ),
              ),
            ),
            const SizedBox(height: 20),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text('Crecimiento'),
                Text('$_enNivel de $galletasPorNivel para el nivel ${_nivel + 1}'),
              ],
            ),
            const SizedBox(height: 6),
            ClipRRect(
              borderRadius: BorderRadius.circular(6),
              child: LinearProgressIndicator(
                value: _enNivel / galletasPorNivel,
                minHeight: 12,
                color: p.cuerpo,
                backgroundColor: const Color(0xFFE4DEF5),
              ),
            ),
            const Spacer(),
            if (_galletas > 0)
              FilledButton.icon(
                style: FilledButton.styleFrom(
                  backgroundColor: const Color(0xFFF59E0B),
                  foregroundColor: p.tinta,
                ),
                onPressed: _darGalleta,
                icon: const Icon(Icons.cookie),
                label: const Text('Dar galleta'),
              )
            else
              const Text('Ruvi ya comió suficiente hoy. ¡Vuelve mañana!',
                  textAlign: TextAlign.center, style: TextStyle(fontWeight: FontWeight.w600)),
            const SizedBox(height: 10),
            Text('$_galletas de $galletasPorDia galletas hoy · sin anuncios',
                style: const TextStyle(fontSize: 13)),
          ],
        ),
      ),
    );
  }
}
