// Utilidades compartidas por las funciones del servidor (Supabase Edge Functions, Deno).
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';

export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export function respuesta(estado: number, cuerpo: unknown): Response {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });
}

export class ErrorHttp extends Error {
  constructor(public estado: number, mensaje: string) {
    super(mensaje);
  }
}

/** Cliente con service_role: salta las reglas RLS, así que cada función revisa permisos a mano. */
export function clienteAdmin(): SupabaseClient {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export type Coordinador = { id: string; role: 'admin' | 'coordinator'; school_id: string | null };

/** Confirma que quien llama es coordinador (de su colegio) o administrador de Frixmoon. */
export async function exigirCoordinador(admin: SupabaseClient, req: Request): Promise<Coordinador> {
  const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!jwt) throw new ErrorHttp(401, 'Falta la sesión.');
  const { data, error } = await admin.auth.getUser(jwt);
  if (error || !data.user) throw new ErrorHttp(401, 'La sesión no es válida. Vuelve a entrar.');
  const { data: perfil } = await admin.from('profiles').select('id,role,school_id').eq('id', data.user.id).single();
  if (!perfil || (perfil.role !== 'coordinator' && perfil.role !== 'admin')) {
    throw new ErrorHttp(403, 'Solo la coordinación del colegio puede hacer esto.');
  }
  return perfil as Coordinador;
}

/** Revisa que un registro con `school_id` sea del colegio de quien llama (el administrador ve todos). */
export function exigirMismoColegio(yo: Coordinador, schoolId: string | null | undefined) {
  if (yo.role === 'admin') return;
  if (!schoolId || schoolId !== yo.school_id) throw new ErrorHttp(403, 'Ese registro no es de tu colegio.');
}

/** Igual que en la web y la app: juan.perez → juan.perez@usuarios.ruvi.app */
export function correoDeUsuario(usuario: string): string {
  return `${usuario.trim().toLowerCase()}@usuarios.ruvi.app`;
}

const palabras = ['luna', 'buho', 'ruta', 'nube', 'rio', 'sol', 'pino', 'faro', 'lago', 'monte'];

/** Clave fácil de dictar y difícil de adivinar: dos palabras y cuatro números (ej. luna-faro-4821). */
export function claveNueva(): string {
  const n = crypto.getRandomValues(new Uint32Array(3));
  const a = palabras[n[0] % palabras.length];
  const b = palabras[n[1] % palabras.length];
  return `${a}-${b}-${String(n[2] % 10000).padStart(4, '0')}`;
}

export async function manejar(req: Request, fn: (req: Request) => Promise<unknown>): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return respuesta(405, { error: 'Usa POST.' });
  try {
    return respuesta(200, await fn(req));
  } catch (e) {
    if (e instanceof ErrorHttp) return respuesta(e.estado, { error: e.message });
    console.error(e);
    return respuesta(500, { error: 'Error interno del servidor.' });
  }
}
