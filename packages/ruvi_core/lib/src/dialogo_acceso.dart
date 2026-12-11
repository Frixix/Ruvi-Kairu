import 'package:flutter/material.dart';

import 'acceso.dart';
import 'perfil.dart';

/// Pide usuario y contraseña para entrar a un perfil. Devuelve true si entró.
Future<bool> pedirAcceso(BuildContext context, Perfil perfil) async {
  final ok = await showDialog<bool>(
    context: context,
    barrierDismissible: false,
    builder: (_) => _DialogoAcceso(perfil: perfil),
  );
  return ok ?? false;
}

class _DialogoAcceso extends StatefulWidget {
  const _DialogoAcceso({required this.perfil});
  final Perfil perfil;

  @override
  State<_DialogoAcceso> createState() => _DialogoAccesoState();
}

class _DialogoAccesoState extends State<_DialogoAcceso> {
  final _usuario = TextEditingController();
  final _clave = TextEditingController();
  String? _error;
  bool _cargando = false;

  @override
  void dispose() {
    _usuario.dispose();
    _clave.dispose();
    super.dispose();
  }

  Future<void> _entrar() async {
    setState(() {
      _cargando = true;
      _error = null;
    });
    try {
      await iniciarSesion(usuario: _usuario.text, clave: _clave.text, perfil: widget.perfil);
      if (mounted) Navigator.of(context).pop(true);
    } on ErrorAcceso catch (e) {
      setState(() => _error = e.mensaje);
    } catch (_) {
      setState(() => _error = 'No hay conexión. Intenta de nuevo.');
    } finally {
      if (mounted) setState(() => _cargando = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final p = widget.perfil.paleta;
    final nota = widget.perfil == Perfil.estudiante
        ? 'Cada estudiante tiene su propio usuario y clave. Solo verás la ruta de tu hijo.'
        : 'Cada conductor o monitora tiene su propio usuario y clave, asignados por el colegio.';
    return AlertDialog(
      title: Text('Entrar como ${widget.perfil.etiqueta}'),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(nota),
            if (modoDemostracion) ...[
              const SizedBox(height: 8),
              const Text('Modo demostración: cualquier usuario y clave funcionan.',
                  style: TextStyle(fontSize: 12, fontStyle: FontStyle.italic)),
            ],
            const SizedBox(height: 16),
            TextField(
              controller: _usuario,
              decoration: const InputDecoration(labelText: 'Usuario', border: OutlineInputBorder()),
              textInputAction: TextInputAction.next,
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _clave,
              obscureText: true,
              decoration: const InputDecoration(labelText: 'Contraseña', border: OutlineInputBorder()),
              onSubmitted: (_) => _entrar(),
            ),
            if (_error != null) ...[
              const SizedBox(height: 12),
              Text(_error!, style: TextStyle(color: Theme.of(context).colorScheme.error)),
            ],
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: _cargando ? null : () => Navigator.of(context).pop(false),
          child: const Text('Cancelar'),
        ),
        FilledButton(
          style: FilledButton.styleFrom(backgroundColor: p.ala, minimumSize: const Size(120, 48)),
          onPressed: _cargando ? null : _entrar,
          child: Text(_cargando ? 'Entrando…' : 'Entrar a ${p.nombre}'),
        ),
      ],
    );
  }
}
