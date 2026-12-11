// Datos de ejemplo para el modo demostración (sin Supabase).
// El bus se mueve solo: su posición depende de la hora del reloj.
// Lo que el colegio crea en el panel (rutas, paradas, estudiantes, cuentas) vive en `estado`
// mientras la pestaña esté abierta, para poder mostrar el flujo completo sin base de datos.
import type { Evento, FilaAsistencia, FilaEstudiante, Jornada, Novedad, Parada, Punto, RutaEnVivo, VistaHijo } from './tipos';

const hace = (min: number) => new Date(Date.now() - min * 60_000).toISOString();
const en = (min: number) => new Date(Date.now() + min * 60_000).toISOString();
let siguienteId = 100;
const nuevoId = (prefijo: string) => `${prefijo}${siguienteId++}`;

type RutaDemo = { id: string; nombre: string; placa: string | null; conductor: string | null; monitoraId: string | null; monitora: string | null };
type EstudianteDemo = { id: string; nombre: string; grado: string | null; asignaciones: { rutaId: string; paradaId: string; jornada: Jornada }[] };
type CuentaDemo = { id: string; nombre: string; usuario: string | null; rol: 'parent' | 'monitor'; hijos: string[] };

export const estado: {
  rutas: RutaDemo[];
  paradas: Record<string, Parada[]>;
  estudiantes: EstudianteDemo[];
  cuentas: CuentaDemo[];
} = {
  rutas: [
    { id: 'r1', nombre: 'Ruta 1', placa: 'WXY 123', conductor: 'Jorge Díaz', monitoraId: 'm1', monitora: 'Carolina M.' },
    { id: 'r2', nombre: 'Ruta 2', placa: 'TUV 456', conductor: 'Mario Pérez', monitoraId: 'm2', monitora: 'Luis F.' },
    { id: 'r3', nombre: 'Ruta 3', placa: 'QRS 789', conductor: 'Andrés Gil', monitoraId: 'm3', monitora: 'Paola R.' },
  ],
  paradas: {
    r1: [
      { id: 'p11', nombre: 'Centro', orden: 1, lat: 4.6015, lng: -74.0720 },
      { id: 'p12', nombre: 'La Candelaria', orden: 2, lat: 4.5970, lng: -74.0690 },
      { id: 'p13', nombre: 'Teusaquillo', orden: 3, lat: 4.6280, lng: -74.0750 },
      { id: 'p14', nombre: 'Colegio', orden: 4, lat: 4.6480, lng: -74.0640 },
    ],
    r2: [],
    r3: [
      { id: 'p31', nombre: 'Las Acacias', orden: 1, lat: 4.6900, lng: -74.0450 },
      { id: 'p32', nombre: 'El Prado', orden: 2, lat: 4.6780, lng: -74.0520 },
      { id: 'p33', nombre: 'Chapinero', orden: 3, lat: 4.6600, lng: -74.0600 },
      { id: 'p34', nombre: 'Colegio', orden: 4, lat: 4.6480, lng: -74.0640 },
    ],
  },
  estudiantes: [
    { id: 'e1', nombre: 'Ana Gómez', grado: '3.°', asignaciones: [{ rutaId: 'r3', paradaId: 'p32', jornada: 'morning' }] },
    { id: 'e2', nombre: 'Juan Pérez', grado: '5.°', asignaciones: [
      { rutaId: 'r3', paradaId: 'p31', jornada: 'morning' }, { rutaId: 'r3', paradaId: 'p31', jornada: 'afternoon' }] },
    { id: 'e3', nombre: 'Sofía Ruiz', grado: '7.°', asignaciones: [{ rutaId: 'r1', paradaId: 'p11', jornada: 'morning' }] },
  ],
  cuentas: [
    { id: 'f1', nombre: 'Laura Pérez', usuario: 'juan.perez', rol: 'parent', hijos: ['Juan Pérez'] },
    { id: 'f2', nombre: 'Marta Gómez', usuario: 'ana.gomez', rol: 'parent', hijos: ['Ana Gómez'] },
    { id: 'm1', nombre: 'Carolina M.', usuario: 'carolina.m', rol: 'monitor', hijos: [] },
    { id: 'm2', nombre: 'Luis F.', usuario: 'luis.f', rol: 'monitor', hijos: [] },
    { id: 'm3', nombre: 'Paola R.', usuario: 'paola.r', rol: 'monitor', hijos: [] },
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

const viajesDemo: Record<string, { desfase: number; iniciado: number; llega: number; aBordo: number }> = {
  r1: { desfase: 0, iniciado: 35, llega: 12, aBordo: 15 },
  r3: { desfase: 120, iniciado: 20, llega: 18, aBordo: 12 },
};

export function demoRutasEnVivo(): RutaEnVivo[] {
  return estado.rutas.map((r) => {
    const v = viajesDemo[r.id];
    const paradas = estado.paradas[r.id] ?? [];
    const inscritos = estado.estudiantes.filter((e) => e.asignaciones.some((a) => a.rutaId === r.id)).length;
    return {
      id: r.id, nombre: r.nombre, placa: r.placa, conductor: r.conductor, monitora: r.monitora,
      inscritos: Math.max(inscritos, v ? v.aBordo + 1 : inscritos),
      viaje: v && paradas.length > 1
        ? { id: `t-${r.id}`, jornada: 'morning', iniciado: hace(v.iniciado), llegadaColegio: en(v.llega), aBordo: v.aBordo,
            posicion: posicionSimulada(paradas, v.desfase) }
        : null,
    };
  });
}

export function demoParadas(rutaId: string): Parada[] {
  return [...(estado.paradas[rutaId] ?? [])].sort((a, b) => a.orden - b.orden);
}

export function demoEstudiantes(): FilaEstudiante[] {
  return estado.estudiantes.map((e) => ({
    id: e.id, nombre: e.nombre, grado: e.grado,
    rutas: e.asignaciones.map((a) => ({
      ruta: estado.rutas.find((r) => r.id === a.rutaId)?.nombre ?? '—',
      parada: estado.paradas[a.rutaId]?.find((p) => p.id === a.paradaId)?.nombre ?? '—',
      jornada: a.jornada,
    })),
  })).sort((x, y) => x.nombre.localeCompare(y.nombre, 'es'));
}

export function demoAsistencia(fecha: string): FilaAsistencia[] {
  // Cambia un poco según el día para que el historial y la descarga se vean distintos.
  const semilla = Number(fecha.slice(-2));
  return [
    { estudianteId: 'e1', estudiante: 'Ana Gómez', ruta: 'Ruta 3', subio: hace(18), bajo: null, colegio: null, noAbordo: false },
    { estudianteId: 'e2', estudiante: 'Juan Pérez', ruta: 'Ruta 3', subio: hace(20), bajo: null, colegio: null, noAbordo: false },
    semilla % 3 === 0
      ? { estudianteId: 'e3', estudiante: 'Sofía Ruiz', ruta: 'Ruta 1', subio: null, bajo: null, colegio: null, noAbordo: true }
      : { estudianteId: 'e3', estudiante: 'Sofía Ruiz', ruta: 'Ruta 1', subio: hace(34), bajo: null, colegio: hace(2), noAbordo: false },
  ];
}

export function demoNovedades(): Novedad[] {
  return [{ id: 'n1', tipo: 'traffic', mensaje: 'Trancón en la Caracas, vamos 10 minutos tarde.', ruta: 'Ruta 1', autor: 'Carolina M.', hora: hace(8) }];
}

export function demoVistaHijo(): VistaHijo {
  const paradas = demoParadas('r3');
  return {
    estudiante: { id: 'e2', nombre: 'Juan Pérez', grado: '5.°' },
    ruta: { id: 'r3', nombre: 'Ruta 3', placa: 'QRS 789', conductor: 'Andrés Gil', jornada: 'morning', paradaId: 'p31', paradas },
    viaje: { id: 't-r3', posicion: posicionSimulada(paradas, 120), llegadaParada: null, llegadaColegio: en(18) },
    eventos: [{ evento: 'boarded', hora: hace(20) }],
    ausenteHoy: false,
  };
}

/** Últimos 30 días de Juan: subió y llegó entre semana, con un par de ausencias. */
export function demoHistorial(): { evento: Evento; hora: string }[] {
  const eventos: { evento: Evento; hora: string }[] = [];
  for (let d = 1; d <= 30; d++) {
    const dia = new Date();
    dia.setDate(dia.getDate() - d);
    if (dia.getDay() === 0 || dia.getDay() === 6) continue;
    const a = (h: number, m: number) => { const x = new Date(dia); x.setHours(h, m, 0, 0); return x.toISOString(); };
    if (d % 9 === 4) { eventos.push({ evento: 'no_show', hora: a(6, 40) }); continue; }
    eventos.push({ evento: 'boarded', hora: a(6, 38 + (d % 6)) });
    eventos.push({ evento: 'arrived_school', hora: a(7, 10 + (d % 7)) });
    eventos.push({ evento: 'boarded', hora: a(14, 5 + (d % 4)) });
    eventos.push({ evento: 'alighted', hora: a(14, 41 + (d % 8)) });
  }
  return eventos;
}

// ---------------------------------------------------------------- Lo que crea el colegio

export function guardarRuta(r: { id?: string; name: string; vehicle_plate: string | null; driver_name: string | null; monitor_id: string | null }) {
  const monitora = estado.cuentas.find((c) => c.id === r.monitor_id)?.nombre ?? null;
  const datos = { nombre: r.name, placa: r.vehicle_plate, conductor: r.driver_name, monitoraId: r.monitor_id, monitora };
  if (r.id) Object.assign(estado.rutas.find((x) => x.id === r.id)!, datos);
  else { const id = nuevoId('r'); estado.rutas.push({ id, ...datos }); estado.paradas[id] = []; }
}

export function agregarParada(rutaId: string, p: { nombre: string; orden: number; lat: number; lng: number }) {
  (estado.paradas[rutaId] ??= []).push({ id: nuevoId('p'), ...p });
}

export function borrarParada(rutaId: string, paradaId: string) {
  if (estado.estudiantes.some((e) => e.asignaciones.some((a) => a.paradaId === paradaId))) {
    throw new Error('Hay estudiantes asignados a esta parada. Cámbialos de parada antes de borrarla.');
  }
  estado.paradas[rutaId] = (estado.paradas[rutaId] ?? []).filter((p) => p.id !== paradaId);
}

export function intercambiarParadas(rutaId: string, a: string, b: string) {
  const lista = estado.paradas[rutaId] ?? [];
  const pa = lista.find((p) => p.id === a)!, pb = lista.find((p) => p.id === b)!;
  [pa.orden, pb.orden] = [pb.orden, pa.orden];
}

export function crearEstudiante(e: { nombre: string; grado: string; rutaId: string | null; paradaId: string | null; jornadas: Jornada[] }): string {
  const id = nuevoId('e');
  estado.estudiantes.push({
    id, nombre: e.nombre.trim(), grado: e.grado.trim() || null,
    asignaciones: e.rutaId && e.paradaId ? e.jornadas.map((jornada) => ({ rutaId: e.rutaId!, paradaId: e.paradaId!, jornada })) : [],
  });
  return id;
}

function claveDemo() {
  const palabras = ['luna', 'buho', 'ruta', 'nube', 'faro', 'pino'];
  const n = () => Math.floor(Math.random() * palabras.length);
  return `${palabras[n()]}-${palabras[n()]}-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`;
}

export function crearCuenta(c: { rol: 'parent' | 'monitor'; nombre: string; usuario: string; estudianteId?: string }) {
  const usuario = c.usuario.trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,40}$/.test(usuario)) {
    throw new Error('El usuario solo puede tener minúsculas, números, punto, guion y guion bajo (3 a 40).');
  }
  if (estado.cuentas.some((x) => x.usuario === usuario)) throw new Error(`El usuario ${usuario} ya existe. Elige otro.`);
  const id = nuevoId(c.rol === 'parent' ? 'f' : 'm');
  const hijo = estado.estudiantes.find((e) => e.id === c.estudianteId)?.nombre;
  estado.cuentas.push({ id, nombre: c.nombre.trim(), usuario, rol: c.rol, hijos: hijo ? [hijo] : [] });
  return { id, nombre: c.nombre.trim(), usuario, clave: claveDemo() };
}

export function restablecerClave(perfilId: string) {
  const c = estado.cuentas.find((x) => x.id === perfilId);
  if (!c) throw new Error('No existe esa cuenta.');
  return { id: c.id, nombre: c.nombre, usuario: c.usuario, clave: claveDemo() };
}

export function emitirCarnets(ids: string[]) {
  return ids.map((estudianteId) => {
    const bytes = crypto.getRandomValues(new Uint8Array(24));
    const token = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return { estudianteId, codigo: `RUVI1:${token}` };
  });
}

// ---------------------------------------------------------------- Familia: mascota y autorización

const mascota = { xp: 7, galletas: 10, dia: '' };

export function demoMascota(hoy: string) {
  if (mascota.dia !== hoy) { mascota.dia = hoy; mascota.galletas = 10; }
  return { xp: mascota.xp, galletas: mascota.galletas };
}

export function demoDarGalleta(hoy: string) {
  demoMascota(hoy);
  if (mascota.galletas > 0) { mascota.galletas--; mascota.xp++; }
  return { xp: mascota.xp, galletas: mascota.galletas };
}
