// Lo que el colegio necesita para armar el piloto solo (RF-16 a RF-18, RF-20, RF-23, RF-25):
// rutas y paradas, estudiantes, cuentas con usuario y clave, y carnets con QR.
// Crear cuentas y emitir carnets pasa por funciones del servidor (supabase/functions),
// porque necesitan permisos que el navegador nunca debe tener.
/* eslint-disable @typescript-eslint/no-explicit-any */
import { cliente, modoDemostracion } from './supabase';
import * as demo from './demo';
import type { Jornada, Parada, Punto } from './tipos';

export type RutaAdmin = {
  id: string; nombre: string; placa: string | null; conductor: string | null;
  monitoraId: string | null; monitora: string | null; paradas: number;
};
export type Cuenta = { id: string; nombre: string; usuario: string | null; rol: 'parent' | 'monitor'; hijos: string[] };
export type Credencial = { id: string; nombre: string; usuario: string | null; clave: string };
export type Carnet = { estudianteId: string; codigo: string };
export type NuevoEstudiante = {
  nombre: string; grado: string; rutaId: string | null; paradaId: string | null; jornadas: Jornada[];
};

function revisar<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
}

async function colegioActual(): Promise<string> {
  const sb = cliente();
  const { data: u } = await sb.auth.getUser();
  const p = revisar(await sb.from('profiles').select('school_id').eq('id', u.user?.id ?? '').single()) as any;
  if (!p.school_id) throw new Error('Tu cuenta no tiene colegio asignado.');
  return p.school_id;
}

/** Llama una función del servidor y devuelve su respuesta o el mensaje de error que trae. */
async function funcion<T>(nombre: string, cuerpo: Record<string, unknown>): Promise<T> {
  const { data, error } = await cliente().functions.invoke(nombre, { body: cuerpo });
  if (error) {
    let mensaje = error.message;
    try { mensaje = (await (error as any).context.json()).error ?? mensaje; } catch { /* sin cuerpo */ }
    throw new Error(mensaje);
  }
  return data as T;
}

/** Sugiere un usuario a partir del nombre: "Juan Pérez Gómez" → "juan.perez". */
export function sugerirUsuario(nombre: string): string {
  const partes = nombre.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z\s]/g, '').trim().split(/\s+/).filter(Boolean);
  return partes.slice(0, 2).join('.');
}

// ---------------------------------------------------------------- Rutas y paradas (RF-16)

export async function listaRutas(): Promise<RutaAdmin[]> {
  if (modoDemostracion) return demo.estado.rutas.map((r) => ({ ...r, paradas: (demo.estado.paradas[r.id] ?? []).length }));
  const filas = revisar(await cliente().from('routes')
    .select('id,name,vehicle_plate,driver_name,monitor_id,monitor:profiles(full_name),stops(count)')
    .eq('active', true).order('name')) as any[];
  return filas.map((r) => ({
    id: r.id, nombre: r.name, placa: r.vehicle_plate, conductor: r.driver_name, monitoraId: r.monitor_id,
    monitora: (Array.isArray(r.monitor) ? r.monitor[0] : r.monitor)?.full_name ?? null,
    paradas: r.stops?.[0]?.count ?? 0,
  }));
}

export async function guardarRuta(r: { id?: string; nombre: string; placa: string; conductor: string; monitoraId: string | null }) {
  if (!r.nombre.trim()) throw new Error('Ponle un nombre a la ruta.');
  const fila = { name: r.nombre.trim(), vehicle_plate: r.placa.trim() || null, driver_name: r.conductor.trim() || null, monitor_id: r.monitoraId };
  if (modoDemostracion) return demo.guardarRuta({ id: r.id, ...fila });
  const sb = cliente();
  if (r.id) revisar(await sb.from('routes').update(fila).eq('id', r.id));
  else revisar(await sb.from('routes').insert({ ...fila, school_id: await colegioActual() }));
}

export async function agregarParada(rutaId: string, nombre: string, punto: Punto, actuales: Parada[]) {
  if (!nombre.trim()) throw new Error('Escribe el nombre de la parada.');
  const orden = actuales.reduce((m, p) => Math.max(m, p.orden), 0) + 1;
  if (modoDemostracion) return demo.agregarParada(rutaId, { nombre: nombre.trim(), orden, ...punto });
  revisar(await cliente().from('stops').insert({ route_id: rutaId, name: nombre.trim(), lat: punto.lat, lng: punto.lng, order_index: orden }));
}

export async function borrarParada(rutaId: string, paradaId: string) {
  if (modoDemostracion) return demo.borrarParada(rutaId, paradaId);
  const r = await cliente().from('stops').delete().eq('id', paradaId);
  if (r.error) throw new Error(r.error.code === '23503'
    ? 'Hay estudiantes asignados a esta parada. Cámbialos de parada antes de borrarla.' : r.error.message);
}

/** Cambia el orden de dos paradas vecinas (el orden es único por ruta, por eso pasa por un valor temporal). */
export async function moverParada(rutaId: string, a: Parada, b: Parada) {
  if (modoDemostracion) return demo.intercambiarParadas(rutaId, a.id, b.id);
  const sb = cliente();
  revisar(await sb.from('stops').update({ order_index: -1 }).eq('id', a.id));
  revisar(await sb.from('stops').update({ order_index: a.orden }).eq('id', b.id));
  revisar(await sb.from('stops').update({ order_index: b.orden }).eq('id', a.id));
}

// ---------------------------------------------------------------- Estudiantes (RF-17)

export async function crearEstudiante(e: NuevoEstudiante): Promise<string> {
  if (!e.nombre.trim()) throw new Error('Escribe el nombre del estudiante.');
  if (e.rutaId && !e.paradaId) throw new Error('Elige la parada del estudiante.');
  if (modoDemostracion) return demo.crearEstudiante(e);
  const sb = cliente();
  const fila = revisar(await sb.from('students')
    .insert({ school_id: await colegioActual(), full_name: e.nombre.trim(), grade: e.grado.trim() || null })
    .select('id').single()) as any;
  if (e.rutaId && e.paradaId && e.jornadas.length) {
    revisar(await sb.from('route_students').insert(
      e.jornadas.map((shift) => ({ route_id: e.rutaId, student_id: fila.id, stop_id: e.paradaId, shift })),
    ));
  }
  return fila.id;
}

// ---------------------------------------------------------------- Cuentas (RF-25)

export async function listaCuentas(): Promise<Cuenta[]> {
  if (modoDemostracion) return demo.estado.cuentas.map((c) => ({ ...c }));
  const filas = revisar(await cliente().from('profiles')
    .select('id,full_name,username,role,guardians(students(full_name))')
    .in('role', ['parent', 'monitor']).order('full_name')) as any[];
  return filas.map((p) => ({
    id: p.id, nombre: p.full_name, usuario: p.username, rol: p.role,
    hijos: (p.guardians ?? []).map((g: any) => (Array.isArray(g.students) ? g.students[0] : g.students)?.full_name).filter(Boolean),
  }));
}

export async function listaMonitoras(): Promise<{ id: string; nombre: string }[]> {
  return (await listaCuentas()).filter((c) => c.rol === 'monitor').map((c) => ({ id: c.id, nombre: c.nombre }));
}

export async function crearCuenta(c: { rol: 'parent' | 'monitor'; nombre: string; usuario: string; estudianteId?: string }): Promise<Credencial> {
  if (modoDemostracion) return demo.crearCuenta(c);
  return funcion<Credencial>('cuentas', { accion: 'crear', ...c });
}

export async function restablecerClave(perfilId: string): Promise<Credencial> {
  if (modoDemostracion) return demo.restablecerClave(perfilId);
  return funcion<Credencial>('cuentas', { accion: 'restablecer', perfilId });
}

// ---------------------------------------------------------------- Carnets con QR (RF-18, RF-23)

/** Emite carnets nuevos. Los anteriores de esos estudiantes dejan de funcionar. */
export async function emitirCarnets(estudianteIds: string[]): Promise<Carnet[]> {
  if (estudianteIds.length === 0) throw new Error('Elige al menos un estudiante.');
  if (modoDemostracion) return demo.emitirCarnets(estudianteIds);
  return funcion<Carnet[]>('carnets', { estudianteIds });
}
