// Datos de ejemplo para el modo demostración (sin Supabase).
// El bus se mueve solo: su posición depende de la hora del reloj.
import type { FilaAsistencia, FilaEstudiante, Novedad, Parada, Punto, RutaEnVivo, VistaHijo } from './tipos';

const hace = (min: number) => new Date(Date.now() - min * 60_000).toISOString();
const en = (min: number) => new Date(Date.now() + min * 60_000).toISOString();

const recorridos: Record<string, Parada[]> = {
  r1: [
    { id: 'p11', nombre: 'Centro', orden: 1, lat: 4.6015, lng: -74.0720 },
    { id: 'p12', nombre: 'La Candelaria', orden: 2, lat: 4.5970, lng: -74.0690 },
    { id: 'p13', nombre: 'Teusaquillo', orden: 3, lat: 4.6280, lng: -74.0750 },
    { id: 'p14', nombre: 'Colegio', orden: 4, lat: 4.6480, lng: -74.0640 },
  ],
  r3: [
    { id: 'p31', nombre: 'Las Acacias', orden: 1, lat: 4.6900, lng: -74.0450 },
    { id: 'p32', nombre: 'El Prado', orden: 2, lat: 4.6780, lng: -74.0520 },
    { id: 'p33', nombre: 'Chapinero', orden: 3, lat: 4.6600, lng: -74.0600 },
    { id: 'p34', nombre: 'Colegio', orden: 4, lat: 4.6480, lng: -74.0640 },
  ],
};

/** Posición sobre el recorrido según el reloj: da una vuelta cada 6 minutos. */
function posicionSimulada(paradas: Parada[], desfase = 0): Punto & { hora: string } {
  const t = ((Date.now() / 1000 + desfase) % 360) / 360;
  const tramos = paradas.length - 1;
  const x = t * tramos;
  const i = Math.min(Math.floor(x), tramos - 1);
  const f = x - i;
  const a = paradas[i], b = paradas[i + 1];
  return { lat: a.lat + (b.lat - a.lat) * f, lng: a.lng + (b.lng - a.lng) * f, hora: new Date().toISOString() };
}

export function demoRutasEnVivo(): RutaEnVivo[] {
  return [
    { id: 'r1', nombre: 'Ruta 1', placa: 'WXY 123', conductor: 'Jorge Díaz', monitora: 'Carolina M.', inscritos: 16,
      viaje: { id: 't1', jornada: 'morning', iniciado: hace(35), llegadaColegio: en(12), aBordo: 15,
        posicion: posicionSimulada(recorridos.r1) } },
    { id: 'r2', nombre: 'Ruta 2', placa: 'TUV 456', conductor: 'Mario Pérez', monitora: 'Luis F.', inscritos: 14, viaje: null },
    { id: 'r3', nombre: 'Ruta 3', placa: 'QRS 789', conductor: 'Andrés Gil', monitora: 'Paola R.', inscritos: 18,
      viaje: { id: 't3', jornada: 'morning', iniciado: hace(20), llegadaColegio: en(18), aBordo: 12,
        posicion: posicionSimulada(recorridos.r3, 120) } },
  ];
}

export function demoParadas(rutaId: string): Parada[] {
  return recorridos[rutaId] ?? [];
}

export function demoEstudiantes(): FilaEstudiante[] {
  return [
    { id: 'e1', nombre: 'Ana Gómez', grado: '3.°', rutas: [{ ruta: 'Ruta 3', parada: 'El Prado', jornada: 'morning' }] },
    { id: 'e2', nombre: 'Juan Pérez', grado: '5.°', rutas: [
      { ruta: 'Ruta 3', parada: 'Las Acacias', jornada: 'morning' },
      { ruta: 'Ruta 3', parada: 'Las Acacias', jornada: 'afternoon' }] },
    { id: 'e3', nombre: 'Sofía Ruiz', grado: '7.°', rutas: [{ ruta: 'Ruta 1', parada: 'Centro', jornada: 'morning' }] },
  ];
}

export function demoAsistencia(): FilaAsistencia[] {
  return [
    { estudianteId: 'e1', estudiante: 'Ana Gómez', ruta: 'Ruta 3', subio: hace(18), bajo: null, colegio: null, noAbordo: false },
    { estudianteId: 'e2', estudiante: 'Juan Pérez', ruta: 'Ruta 3', subio: hace(20), bajo: null, colegio: null, noAbordo: false },
    { estudianteId: 'e3', estudiante: 'Sofía Ruiz', ruta: 'Ruta 1', subio: hace(34), bajo: null, colegio: null, noAbordo: false },
  ];
}

export function demoNovedades(): Novedad[] {
  return [{ id: 'n1', tipo: 'traffic', mensaje: 'Trancón en la Caracas, vamos 10 minutos tarde.', ruta: 'Ruta 1', autor: 'Carolina M.', hora: hace(8) }];
}

export function demoVistaHijo(): VistaHijo {
  const paradas = recorridos.r3;
  return {
    estudiante: { id: 'e2', nombre: 'Juan Pérez', grado: '5.°' },
    ruta: { id: 'r3', nombre: 'Ruta 3', placa: 'QRS 789', conductor: 'Andrés Gil', jornada: 'morning', paradaId: 'p31', paradas },
    viaje: { id: 't3', posicion: posicionSimulada(paradas, 120), llegadaParada: null, llegadaColegio: en(18) },
    eventos: [{ evento: 'boarded', hora: hace(20) }],
    ausenteHoy: false,
  };
}
