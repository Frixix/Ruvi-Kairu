import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Sin datos de Supabase la web corre en modo demostración, con datos de ejemplo. */
export const modoDemostracion = !url || !anonKey;

/** Cliente único de Supabase. Solo existe fuera del modo demostración. */
export const supabase: SupabaseClient | null = modoDemostracion
  ? null
  : createClient(url!, anonKey!, {
      auth: { persistSession: true, autoRefreshToken: true },
    });

/**
 * Cliente de un solo uso, sin guardar sesión. Sirve para comprobar usuario, clave y rol
 * de otra cuenta antes de cambiar de perfil, sin cerrar la sesión actual si algo falla.
 */
export function clienteVerificacion(): SupabaseClient {
  if (modoDemostracion) throw new Error('Supabase no está configurado.');
  return createClient(url!, anonKey!, {
    auth: { persistSession: false, autoRefreshToken: false, storageKey: 'ruvi-verificacion' },
  });
}

export function cliente(): SupabaseClient {
  if (!supabase) throw new Error('Supabase no está configurado.');
  return supabase;
}

/**
 * El colegio crea cada cuenta con un usuario corto (ej. juan.perez).
 * Supabase pide correo, así que el usuario se convierte en un correo interno.
 * Debe coincidir con la app del celular (packages/ruvi_core/lib/src/acceso.dart).
 */
export function correoDeUsuario(usuario: string): string {
  const u = usuario.trim().toLowerCase();
  return u.includes('@') ? u : `${u}@usuarios.ruvi.app`;
}
