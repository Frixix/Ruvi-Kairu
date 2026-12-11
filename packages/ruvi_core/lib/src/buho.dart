import 'dart:math' as math;

import 'package:flutter/material.dart';

import 'perfil.dart';

/// Dibuja el búho (Ruvi o Kairu) sobre un lienzo de 200 × 200 unidades.
class _PintorBuho extends CustomPainter {
  _PintorBuho({required this.paleta, required this.mirada, required this.parpado});

  final Paleta paleta;

  /// Desplazamiento de las pupilas, en unidades del dibujo (±8).
  final Offset mirada;

  /// 0 = ojos abiertos, 1 = ojos cerrados.
  final double parpado;

  static const _ambar = Color(0xFFF59E0B);
  static const _pupila = Color(0xFF1A1033);
  static const _rubor = Color(0x73F472B6);

  @override
  void paint(Canvas canvas, Size size) {
    canvas.save();
    canvas.scale(size.width / 200, size.height / 200);
    final p = Paint()..isAntiAlias = true;

    // Penachos
    p.color = paleta.cuerpo;
    canvas.drawPath(
        Path()
          ..moveTo(56, 60)
          ..cubicTo(44, 40, 50, 24, 72, 40)
          ..close(),
        p);
    canvas.drawPath(
        Path()
          ..moveTo(144, 60)
          ..cubicTo(156, 40, 150, 24, 128, 40)
          ..close(),
        p);

    // Alas
    p.color = paleta.ala;
    _ovaloRotado(canvas, const Offset(30, 130), 30, 60, -12, p);
    _ovaloRotado(canvas, const Offset(170, 130), 30, 60, 12, p);

    // Cuerpo
    p.color = paleta.cuerpo;
    canvas.drawOval(Rect.fromCenter(center: const Offset(100, 116), width: 160, height: 152), p);

    // Panza en forma de corazón
    p.color = paleta.panza;
    canvas.drawPath(
        Path()
          ..moveTo(100, 184)
          ..cubicTo(70, 168, 60, 152, 71, 141)
          ..cubicTo(80, 132, 94, 134, 100, 145)
          ..cubicTo(106, 134, 120, 132, 129, 141)
          ..cubicTo(140, 152, 130, 168, 100, 184)
          ..close(),
        p);
    final plumas = Paint()
      ..color = paleta.marca
      ..style = PaintingStyle.stroke
      ..strokeWidth = 3
      ..strokeCap = StrokeCap.round;
    canvas.drawPath(
        Path()
          ..moveTo(88, 156)
          ..relativeQuadraticBezierTo(5, 5, 10, 0)
          ..moveTo(102, 156)
          ..relativeQuadraticBezierTo(5, 5, 10, 0),
        plumas);

    // Ojos
    for (final cx in const [72.0, 128.0]) {
      p.color = paleta.disco;
      canvas.drawCircle(Offset(cx, 100), 35, p);
      p.color = Colors.white;
      canvas.drawCircle(Offset(cx, 100), 27, p);
      final c = Offset(cx, 102) + mirada;
      p.color = _ambar;
      canvas.drawCircle(c, 17, p);
      p.color = _pupila;
      canvas.drawCircle(c, 13, p);
      p.color = Colors.white;
      canvas.drawCircle(c + const Offset(5, -6), 5, p);
      canvas.drawCircle(c + const Offset(-5, 6), 2.5, p);
      if (parpado > 0) {
        p.color = paleta.ala;
        canvas.drawOval(
            Rect.fromCenter(center: Offset(cx, 100), width: 56, height: 56 * parpado), p);
      }
    }

    // Cachetes, pico y patas
    p.color = _rubor;
    canvas.drawOval(Rect.fromCenter(center: const Offset(50, 134), width: 22, height: 12), p);
    canvas.drawOval(Rect.fromCenter(center: const Offset(150, 134), width: 22, height: 12), p);
    p.color = _ambar;
    canvas.drawPath(
        Path()
          ..moveTo(94, 122)
          ..quadraticBezierTo(100, 116, 106, 122)
          ..quadraticBezierTo(100, 132, 94, 122)
          ..close(),
        p);
    canvas.drawOval(Rect.fromCenter(center: const Offset(84, 191), width: 16, height: 10), p);
    canvas.drawOval(Rect.fromCenter(center: const Offset(116, 191), width: 16, height: 10), p);

    canvas.restore();
  }

  void _ovaloRotado(Canvas canvas, Offset centro, double ancho, double alto, double grados, Paint p) {
    canvas.save();
    canvas.translate(centro.dx, centro.dy);
    canvas.rotate(grados * math.pi / 180);
    canvas.drawOval(Rect.fromCenter(center: Offset.zero, width: ancho, height: alto), p);
    canvas.restore();
  }

  @override
  bool shouldRepaint(_PintorBuho old) =>
      old.mirada != mirada || old.parpado != parpado || old.paleta != paleta;
}

/// Búho que parpadea y mira a los lados solo.
/// Si se pasa [seguir] (0 a 1), mira de izquierda a derecha siguiendo ese valor.
class BuhoAnimado extends StatefulWidget {
  const BuhoAnimado({super.key, required this.perfil, this.tamano = 200, this.seguir});

  final Perfil perfil;
  final double tamano;
  final double? seguir;

  @override
  State<BuhoAnimado> createState() => _BuhoAnimadoState();
}

class _BuhoAnimadoState extends State<BuhoAnimado> with SingleTickerProviderStateMixin {
  late final AnimationController _reloj =
      AnimationController(vsync: this, duration: const Duration(seconds: 5))..repeat();

  @override
  void dispose() {
    _reloj.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _reloj,
      builder: (context, _) {
        final t = _reloj.value;
        final Offset mirada;
        if (widget.seguir != null) {
          mirada = Offset(-8 + 16 * widget.seguir!, 5);
        } else {
          mirada = Offset(6 * math.sin(t * 2 * math.pi), 0);
        }
        // Parpadeo corto cerca del 92 % de cada ciclo.
        final d = (t - 0.92).abs();
        final parpado = d < 0.03 ? 1 - d / 0.03 : 0.0;
        return SizedBox.square(
          dimension: widget.tamano,
          child: CustomPaint(
            painter: _PintorBuho(paleta: widget.perfil.paleta, mirada: mirada, parpado: parpado),
          ),
        );
      },
    );
  }
}

/// El búho delante de la luna de Frixmoon.
class BuhoConLuna extends StatelessWidget {
  const BuhoConLuna({super.key, required this.perfil, this.tamano = 280, this.seguir});

  final Perfil perfil;
  final double tamano;
  final double? seguir;

  @override
  Widget build(BuildContext context) {
    final p = perfil.paleta;
    return SizedBox.square(
      dimension: tamano,
      child: Stack(
        alignment: Alignment.bottomCenter,
        children: [
          Container(
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: p.luna,
              boxShadow: [BoxShadow(color: p.luna.withAlpha(70), blurRadius: 80, spreadRadius: 10)],
            ),
          ),
          Positioned.fill(child: CustomPaint(painter: _PintorCrateres(p.crater))),
          Padding(
            padding: const EdgeInsets.only(bottom: 4),
            child: BuhoAnimado(perfil: perfil, tamano: tamano * 0.7, seguir: seguir),
          ),
        ],
      ),
    );
  }
}

class _PintorCrateres extends CustomPainter {
  _PintorCrateres(this.color);
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final k = size.width / 300;
    final p = Paint()..color = color;
    for (final c in const [
      [92.0, 70.0, 20.0],
      [206.0, 58.0, 12.0],
      [236.0, 128.0, 18.0],
      [58.0, 150.0, 11.0],
      [150.0, 34.0, 7.0],
    ]) {
      canvas.drawCircle(Offset(c[0] * k, c[1] * k), c[2] * k, p);
    }
  }

  @override
  bool shouldRepaint(_PintorCrateres old) => old.color != color;
}
