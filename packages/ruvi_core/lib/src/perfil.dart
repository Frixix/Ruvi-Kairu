import 'package:flutter/material.dart';

/// Los dos perfiles de la app. Cada uno tiene su búho y sus colores.
enum Perfil { estudiante, conductor }

/// Colores de cada búho y de su pantalla.
class Paleta {
  const Paleta({
    required this.nombre,
    required this.cuerpo,
    required this.ala,
    required this.disco,
    required this.panza,
    required this.marca,
    required this.fondo,
    required this.luna,
    required this.crater,
    required this.claro,
    required this.tinta,
  });

  final String nombre;
  final Color cuerpo;
  final Color ala;
  final Color disco;
  final Color panza;
  final Color marca;
  final Color fondo;
  final Color luna;
  final Color crater;
  final Color claro;
  final Color tinta;
}

const paletaRuvi = Paleta(
  nombre: 'Ruvi',
  cuerpo: Color(0xFF7C3AED),
  ala: Color(0xFF6D28D9),
  disco: Color(0xFFC4B5FD),
  panza: Color(0xFFEDE9FE),
  marca: Color(0xFFA78BFA),
  fondo: Color(0xFF241147),
  luna: Color(0xFFEDE7FF),
  crater: Color(0xFFD9CFFA),
  claro: Color(0xFFF7F5FF),
  tinta: Color(0xFF1E0F3D),
);

const paletaKairu = Paleta(
  nombre: 'Kairu',
  cuerpo: Color(0xFF059669),
  ala: Color(0xFF047857),
  disco: Color(0xFFA7F3D0),
  panza: Color(0xFFD1FAE5),
  marca: Color(0xFF6EE7B7),
  fondo: Color(0xFF021A14),
  luna: Color(0xFFE4F6EC),
  crater: Color(0xFFC9EADA),
  claro: Color(0xFFF3FBF7),
  tinta: Color(0xFF052E25),
);

extension PerfilX on Perfil {
  Paleta get paleta => this == Perfil.estudiante ? paletaRuvi : paletaKairu;
  String get nombre => paleta.nombre;
  String get etiqueta => this == Perfil.estudiante ? 'estudiante' : 'conductor';

  /// Rol en la tabla `profiles` de Supabase.
  String get rolBaseDatos => this == Perfil.estudiante ? 'parent' : 'monitor';
}
