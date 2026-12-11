import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { clienteVerificacion, correoDeUsuario, modoDemostracion, supabase } from './supabase';
import type { Perfil, Rol } from './tipos';

type Sesion = {
  cargando: boolean;
  perfil: Perfil | null;
  /** Con `rolEsperado` solo deja entrar si la cuenta tiene ese rol (cambio de perfil, RF-26). */
  entrar: (usuario: string, clave: string, rolEsperado?: Rol) => Promise<Perfil>;
  salir: () => Promise<void>;
};

const Contexto = createContext<Sesion | null>(null);
const CLAVE_DEMO = 'ruvi-demo-perfil';

/** En modo demostración el rol sale del usuario: "colegio", "admin", "monitora" o cualquier otro (familia). */
function perfilDemo(usuario: string, rolEsperado?: Rol): Perfil {
  const u = usuario.toLowerCase();
  const role: Rol = rolEsperado ? rolEsperado : u.includes('admin') ? 'admin'
    : u.includes('colegio') || u.includes('coord') ? 'coordinator'
    : u.includes('monitor') || u.includes('conductor') ? 'monitor'
    : 'parent';
  const nombres: Record<Rol, string> = {
    admin: 'Administrador', coordinator: 'Coordinación', monitor: 'Carolina M.', parent: 'Familia Pérez',
  };
  return { id: 'demo', role, full_name: nombres[role], school_id: 'demo' };
}

async function leerPerfil(id: string): Promise<Perfil | null> {
  const { data } = await supabase!.from('profiles').select('id,role,full_name,school_id').eq('id', id).maybeSingle();
  return (data as Perfil | null) ?? null;
}

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    if (modoDemostracion || !supabase) {
      const guardado = sessionStorage.getItem(CLAVE_DEMO);
      if (guardado) setPerfil(JSON.parse(guardado));
      setCargando(false);
      return;
    }
    let vivo = true;
    supabase.auth.getSession().then(async ({ data }) => {
      const p = data.session ? await leerPerfil(data.session.user.id) : null;
      if (vivo) { setPerfil(p); setCargando(false); }
    });
    const { data: sub } = supabase.auth.onAuthStateChange((evento) => {
      if (evento === 'SIGNED_OUT') setPerfil(null);
    });
    return () => { vivo = false; sub.subscription.unsubscribe(); };
  }, []);

  const entrar = useCallback(async (usuario: string, clave: string, rolEsperado?: Rol) => {
    if (!usuario.trim() || !clave) throw new Error('Escribe tu usuario y tu contraseña.');
    if (modoDemostracion || !supabase) {
      const p = perfilDemo(usuario, rolEsperado);
      sessionStorage.setItem(CLAVE_DEMO, JSON.stringify(p));
      setPerfil(p);
      return p;
    }
    if (rolEsperado) {
      // Primero se comprueba la otra cuenta aparte: si la clave o el rol no sirven, la sesión actual sigue intacta.
      const prueba = clienteVerificacion();
      const r = await prueba.auth.signInWithPassword({ email: correoDeUsuario(usuario), password: clave });
      if (r.error || !r.data.user) throw new Error('Usuario o contraseña incorrectos.');
      const { data: fila } = await prueba.from('profiles').select('role').eq('id', r.data.user.id).maybeSingle();
      await prueba.auth.signOut({ scope: 'local' });
      if (fila?.role !== rolEsperado) {
        throw new Error(rolEsperado === 'monitor' ? 'Esta cuenta no es de monitora o conductor.' : 'Esta cuenta no es de estudiante.');
      }
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email: correoDeUsuario(usuario), password: clave });
    if (error || !data.user) throw new Error('Usuario o contraseña incorrectos.');
    const p = await leerPerfil(data.user.id);
    if (!p) {
      await supabase.auth.signOut();
      throw new Error('Esta cuenta no tiene perfil. Pídele al colegio que la active.');
    }
    setPerfil(p);
    return p;
  }, []);

  const salir = useCallback(async () => {
    sessionStorage.removeItem(CLAVE_DEMO);
    if (supabase) await supabase.auth.signOut();
    setPerfil(null);
  }, []);

  return <Contexto.Provider value={{ cargando, perfil, entrar, salir }}>{children}</Contexto.Provider>;
}

export function useSesion(): Sesion {
  const s = useContext(Contexto);
  if (!s) throw new Error('useSesion va dentro de <ProveedorSesion>.');
  return s;
}

/** Pantalla de inicio de cada rol después de entrar. */
export function inicioDeRol(rol: Rol): string {
  if (rol === 'admin' || rol === 'coordinator') return '/colegio';
  if (rol === 'monitor') return '/kairu';
  return '/familia';
}
