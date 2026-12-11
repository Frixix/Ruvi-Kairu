import 'package:flutter/material.dart';

import 'perfil.dart';

/// Tema de la app según el perfil: morado para Ruvi, verde para Kairu.
ThemeData temaPara(Perfil perfil) {
  final p = perfil.paleta;
  final esquema = ColorScheme.fromSeed(
    seedColor: p.cuerpo,
    primary: p.ala,
    surface: p.claro,
  );
  return ThemeData(
    colorScheme: esquema,
    scaffoldBackgroundColor: p.claro,
    appBarTheme: AppBarTheme(
      backgroundColor: p.claro,
      foregroundColor: p.tinta,
      elevation: 0,
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        minimumSize: const Size.fromHeight(56),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        textStyle: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
      ),
    ),
    cardTheme: CardThemeData(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
    ),
  );
}
