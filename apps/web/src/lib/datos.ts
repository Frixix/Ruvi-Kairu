// Consultas a Supabase. Las reglas de seguridad por fila (RLS) deciden qué ve cada cuenta:
// el colegio ve lo de su colegio y cada familia solo ve a su hijo.
/* eslint-disable @typescript-eslint/no-explicit-any */
import { cliente, modoDemostracion } from './supabase';
import { fechaDeHoy, inicioDeHoy } from './formato';
import * as demo from './demo';
import type { Evento, FilaAsistencia, FilaEstudiante, Jornada, Novedad, Parada, RutaEnVivo, VistaHijo } from './tipos';

function revisar<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
}

const uno = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? v[0] ?? null : v ?? null);

async function ultimaPosicion(viajeId: string) {
  const fila = revisar(
    await cliente().from('trip_positions').select('lat,lng,recorded_at')
      .eq('trip_id', viajeId).order('recorded_at', { ascending: false }).limit(1).maybeSingle(),
  ) as any;
  return fila ? { lat: fila.lat, lng: fila.lng, hora: fila.recorded_at } : null;
}

/** Estudiantes que siguen a bordo: su último evento del viaje es "subió". */
function contarABordo(eventos: { student_id: string; event: Evento }[]): number {
  const ultimo = new Map<string, Evento>();
  for (const e of eventos) ultimo.set(e.student_id, e.event);
  let n = 0;
  for (const ev of ultimo.values()) if (ev === 'boarded') n++;
  return n;
}

// ---------------------------------------------------------------- Colegio

export async function rutasEnVivo(): Promise<RutaEnVivo[]> {
  if (modoDemostracion) return demo.demoRutasEnVivo();
  const sb = cliente();
  const [rutas, viajes, inscritos] = await Promise.all([
    sb.from('routes').select('id,name,vehicle_plate,driver_name,monitor:profiles(full_name)').eq('active', true).order('name'),
    sb.from('trips').select('id,route_id,shift,started_at,eta_school_at').eq('status', 'active'),
    sb.from('route_students').select('route_id,student_id,shift'),
  ]);
  const listaViajes = revisar(viajes) as any[];
  const listaInscritos = revisar(inscritos) as any[];
  const ids = listaViajes.map((v) => v.id);
  const eventos = ids.length
    ? (revisar(await sb.from('boarding_events').select('trip_id,student_id,event,occurred_at')
        .in('trip_id', ids).order('occurred_at')) as any[])
    : [];
  const posiciones = await Promise.all(ids.map(ultimaPosicion));

  return (revisar(rutas) as any[]).map((r) => {
    const i = listaViajes.findIndex((v) => v.route_id === r.id);
    const v = i >= 0 ? listaViajes[i] : null;
    const deRuta = listaInscritos.filter((x) => x.route_id === r.id && (!v || x.shift === v.shift));
    return {
      id: r.id,
      nombre: r.name,
      placa: r.vehicle_plate,
      conductor: r.driver_name,
      monitora: uno<any>(r.monitor)?.full_name ?? null,
      inscritos: new Set(deRuta.map((x) => x.student_id)).size,
      viaje: v && {
        id: v.id,
        jornada: v.shift,
        iniciado: v.started_at,
        llegadaColegio: v.eta_school_at,
        aBordo: contarABordo(eventos.filter((e) => e.trip_id === v.id)),
        posicion: posiciones[i],
      },
    };
  });
}

export async function paradasDeRuta(rutaId: string): Promise<Parada[]> {
  if (modoDemostracion) return demo.demoParadas(rutaId);
  const filas = revisar(await cliente().from('stops').select('id,name,lat,lng,order_index')
    .eq('route_id', rutaId).order('order_index')) as any[];
  return filas.map((p) => ({ id: p.id, nombre: p.name, lat: p.lat, lng: p.lng, orden: p.order_index }));
}

export const asistenciaDeHoy = () => asistenciaDelDia();

export async function estudiantes(): Promise<FilaEstudiante[]> {
  if (modoDemostracion) return demo.demoEstudiantes();
  const filas = revisar(await cliente().from('students')
    .select('id,full_name,grade,route_students(shift,routes(name),stops(name))')
    .eq('active', true).order('full_name')) as any[];
  return filas.map((e) => ({
    id: e.id,
    nombre: e.full_name,
    grado: e.grade,
    rutas: (e.route_students ?? []).map((rs: any) => ({
      ruta: uno<any>(rs.routes)?.name ?? '—',
      parada: uno<any>(rs.stops)?.name ?? '—',
      jornada: rs.shift as Jornada,
    })),
  }));
}

/** Asistencia de un día (AAAA-MM-DD, hora local). Sirve para la pantalla y para descargar (RF-20). */
export async function asistenciaDelDia(fecha: string = fechaDeHoy()): Promise<FilaAsistencia[]> {
  if (modoDemostracion) return demo.demoAsistencia(fecha);
  const desde = new Date(`${fecha}T00:00:00`);
  const hasta = new Date(desde);
  hasta.setDate(hasta.getDate() + 1);
  const filas = revisar(await cliente().from('boarding_events')
    .select('student_id,event,occurred_at,students(full_name),trips(routes(name))')
    .gte('occurred_at', desde.toISOString()).lt('occurred_at', hasta.toISOString()).order('occurred_at')) as any[];
  const porEstudiante = new Map<string, FilaAsistencia>();
  for (const f of filas) {
    let a = porEstudiante.get(f.student_id);
    if (!a) {
      a = {
        estudianteId: f.student_id,
        estudiante: uno<any>(f.students)?.full_name ?? '—',
        ruta: uno<any>(uno<any>(f.trips)?.routes)?.name ?? '—',
        subio: null, bajo: null, colegio: null, noAbordo: false,
      };
      porEstudiante.set(f.student_id, a);
    }
    if (f.event === 'boarded') a.subio ??= f.occurred_at;
    if (f.event === 'alighted') a.bajo = f.occurred_at;
    if (f.event === 'arrived_school') a.colegio = f.occurred_at;
    if (f.event === 'no_show') a.noAbordo = true;
  }
  return [...porEstudiante.values()].sort((x, y) => x.estudiante.localeCompare(y.estudiante, 'es'));
}

export async function novedadesDeHoy(): Promise<Novedad[]> {
  if (modoDemostracion) return demo.demoNovedades();
  const filas = revisar(await cliente().from('incidents')
    .select('id,type,message,created_at,profiles(full_name),trips(routes(name))')
    .gte('created_at', inicioDeHoy()).order('created_at', { ascending: false })) as any[];
  return filas.map((n) => ({
    id: n.id,
    tipo: n.type,
    mensaje: n.message,
    ruta: uno<any>(uno<any>(n.trips)?.routes)?.name ?? '—',
    autor: uno<any>(n.profiles)?.full_name ?? '—',
    hora: n.created_at,
  }));
}

// ---------------------------------------------------------------- Familia

export async function misHijos(): Promise<{ id: string; nombre: string }[]> {
  if (modoDemostracion) return [{ id: 'e2', nombre: 'Juan Pérez' }];
  const sb = cliente();
  const { data: u } = await sb.auth.getUser();
  const filas = revisar(await sb.from('guardians').select('students(id,full_name)')
    .eq('parent_id', u.user?.id ?? '')) as any[];
  return filas.map((g) => uno<any>(g.students)).filter(Boolean)
    .map((s: any) => ({ id: s.id, nombre: s.full_name }));
}

export async function vistaHijo(estudianteId: string): Promise<VistaHijo> {
  if (modoDemostracion) return demo.demoVistaHijo();
  const sb = cliente();
  const [est, asignaciones, eventos, ausencias] = await Promise.all([
    sb.from('students').select('id,full_name,grade').eq('id', estudianteId).single(),
    sb.from('route_students').select('route_id,stop_id,shift,routes(id,name,vehicle_plate,driver_name)').eq('student_id', estudianteId),
    sb.from('boarding_events').select('event,occurred_at').eq('student_id', estudianteId)
      .gte('occurred_at', inicioDeHoy()).order('occurred_at'),
    sb.from('absence_notices').select('id').eq('student_id', estudianteId).eq('date', fechaDeHoy()),
  ]);
  const e = revisar(est) as any;
  const lista = revisar(asignaciones) as any[];

  // Si hay un viaje activo en alguna de sus rutas se muestra ese; si no, la jornada de la hora actual.
  const rutasIds = lista.map((a) => a.route_id);
  const activos = rutasIds.length
    ? (revisar(await sb.from('trips').select('id,route_id,shift,eta_school_at')
        .eq('status', 'active').in('route_id', rutasIds)) as any[])
    : [];
  const viaje = activos.find((v) => lista.some((a) => a.route_id === v.route_id && a.shift === v.shift)) ?? null;
  const jornadaAhora: Jornada = new Date().getHours() < 12 ? 'morning' : 'afternoon';
  const asignacion = viaje
    ? lista.find((a) => a.route_id === viaje.route_id && a.shift === viaje.shift)
    : lista.find((a) => a.shift === jornadaAhora) ?? lista[0];

  let ruta: VistaHijo['ruta'] = null;
  let datosViaje: VistaHijo['viaje'] = null;
  if (asignacion) {
    const r = uno<any>(asignacion.routes);
    ruta = {
      id: asignacion.route_id, nombre: r?.name ?? '—', placa: r?.vehicle_plate ?? null, conductor: r?.driver_name ?? null,
      jornada: asignacion.shift, paradaId: asignacion.stop_id, paradas: await paradasDeRuta(asignacion.route_id),
    };
  }
  if (viaje && asignacion) {
    const [posicion, eta] = await Promise.all([
      ultimaPosicion(viaje.id),
      sb.from('trip_stop_etas').select('eta_at').eq('trip_id', viaje.id).eq('stop_id', asignacion.stop_id).maybeSingle(),
    ]);
    datosViaje = {
      id: viaje.id, posicion,
      llegadaParada: (revisar(eta) as any)?.eta_at ?? null,
      llegadaColegio: viaje.eta_school_at,
    };
  }
  return {
    estudiante: { id: e.id, nombre: e.full_name, grado: e.grade },
    ruta,
    viaje: datosViaje,
    eventos: (revisar(eventos) as any[]).map((x) => ({ evento: x.event, hora: x.occurred_at })),
    ausenteHoy: (revisar(ausencias) as any[]).length > 0,
  };
}

/** RF-14: la familia avisa que el estudiante no toma la ruta hoy. */
export async function avisarAusencia(estudianteId: string, jornada: Jornada | null): Promise<void> {
  if (modoDemostracion) return;
  const sb = cliente();
  const { data: u } = await sb.auth.getUser();
  revisar(await sb.from('absence_notices').insert({
    student_id: estudianteId, date: fechaDeHoy(), shift: jornada, created_by: u.user?.id,
  }));
}

// ---------------------------------------------------------------- Familia: historial, autorización y minijuego

/** RF-13: subidas, bajadas y llegadas de los últimos 30 días, del más reciente al más antiguo. */
export async function historialHijo(estudianteId: string): Promise<{ evento: Evento; hora: string }[]> {
  if (modoDemostracion) return demo.demoHistorial();
  const desde = new Date();
  desde.setDate(desde.getDate() - 30);
  const filas = revisar(await cliente().from('boarding_events').select('event,occurred_at')
    .eq('student_id', estudianteId).gte('occurred_at', desde.toISOString())
    .lt('occurred_at', inicioDeHoy()).order('occurred_at', { ascending: false })) as any[];
  return filas.map((x) => ({ evento: x.event, hora: x.occurred_at }));
}

/** Versión vigente del texto de autorización (Ley 1581). Cambiarla obliga a aceptar de nuevo. */
export const VERSION_AUTORIZACION = '2026-12-v1';
const CLAVE_AUTORIZACION_DEMO = 'ruvi-demo-autorizacion';

/** RF-15: ¿falta aceptar la autorización para alguno de los hijos? */
export async function faltaAutorizacion(hijos: string[]): Promise<boolean> {
  if (modoDemostracion) return sessionStorage.getItem(CLAVE_AUTORIZACION_DEMO) !== VERSION_AUTORIZACION;
  if (hijos.length === 0) return false;
  const sb = cliente();
  const { data: u } = await sb.auth.getUser();
  const filas = revisar(await sb.from('consents').select('student_id')
    .eq('parent_id', u.user?.id ?? '').eq('policy_version', VERSION_AUTORIZACION).in('student_id', hijos)) as any[];
  return filas.length < hijos.length;
}

export async function aceptarAutorizacion(hijos: string[]): Promise<void> {
  if (modoDemostracion) { sessionStorage.setItem(CLAVE_AUTORIZACION_DEMO, VERSION_AUTORIZACION); return; }
  const sb = cliente();
  const { data: u } = await sb.auth.getUser();
  revisar(await sb.from('consents').upsert(
    hijos.map((student_id) => ({ parent_id: u.user?.id, student_id, policy_version: VERSION_AUTORIZACION })),
    { onConflict: 'parent_id,student_id,policy_version', ignoreDuplicates: true },
  ));
}

export type Mascota = { xp: number; galletas: number };

/** RF-27: la mascota del estudiante. Las galletas se reinician cada día (máximo 10). */
export async function mascotaDe(estudianteId: string): Promise<Mascota> {
  if (modoDemostracion) return demo.demoMascota(fechaDeHoy());
  const fila = revisar(await cliente().from('pets').select('xp,cookies_today,last_fed_on')
    .eq('student_id', estudianteId).maybeSingle()) as any;
  if (!fila) return { xp: 0, galletas: 10 };
  return { xp: fila.xp, galletas: fila.last_fed_on === fechaDeHoy() ? fila.cookies_today : 10 };
}

/** RF-28: dar una galleta. El servidor (feed_pet) controla el límite diario, no el navegador. */
export async function darGalleta(estudianteId: string): Promise<Mascota> {
  if (modoDemostracion) return demo.demoDarGalleta(fechaDeHoy());
  const fila = revisar(await cliente().rpc('feed_pet', { p_student: estudianteId })) as any;
  return { xp: fila.xp, galletas: fila.cookies_today };
}
