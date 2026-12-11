import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Escena } from '../componentes/Escena';
import { inicioDeRol, useSesion } from '../lib/sesion';
import { modoDemostracion } from '../lib/supabase';
import type { Rol } from '../lib/tipos';

const DURACION_VIAJE = 3200;

/**
 * Ingreso: el bosque, la luna y el búho. Al entrar, el bosque se abre, aparece la ruta
 * y el búho la sigue con los ojos. Morado (Ruvi) para familias y colegio; verde (Kairu) para monitoras.
 */
export function Entrar() {
  const { perfil, entrar } = useSesion();
  const ir = useNavigate();
  const [usuario, setUsuario] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [ayuda, setAyuda] = useState(false);
  // Si viene de cambiar de perfil (botón del búho), la entrada se juega de una vez con el nuevo color.
  const desdeCambio = (useLocation().state as { viaje?: Rol } | null)?.viaje ?? null;
  const [viaje, setViaje] = useState<Rol | null>(desdeCambio);
  // Evita saltar directo al inicio mientras se juega la animación de entrada.
  const entrando = useRef(desdeCambio !== null);

  useEffect(() => {
    if (!viaje) return;
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const id = window.setTimeout(() => ir(inicioDeRol(viaje), { replace: true }), reducido ? 400 : DURACION_VIAJE);
    return () => window.clearTimeout(id);
  }, [viaje, ir]);

  if (perfil && !viaje && !entrando.current) return <Navigate to={inicioDeRol(perfil.role)} replace />;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    entrando.current = true;
    try {
      const p = await entrar(usuario, clave);
      setViaje(p.role);
    } catch (err) {
      entrando.current = false;
      setError(err instanceof Error ? err.message : 'No pudimos iniciar sesión.');
      setEnviando(false);
    }
  }

  return (
    <main className={viaje === 'monitor' ? 'ingreso kairu' : 'ingreso'}>
      <Escena kairu={viaje === 'monitor'} viajando={viaje !== null}>
        <p className="lema">La ruta escolar, en vivo</p>
        <form onSubmit={enviar} className="formulario">
          <label>
            Usuario
            <input value={usuario} onChange={(e) => setUsuario(e.target.value)} autoComplete="username"
              autoCapitalize="none" spellCheck={false} placeholder="ej. juan.perez" />
          </label>
          <label>
            Contraseña
            <input type="password" value={clave} onChange={(e) => setClave(e.target.value)} autoComplete="current-password" />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="boton" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
          <button type="button" className="enlace" onClick={() => setAyuda(!ayuda)} aria-expanded={ayuda}>
            ¿Olvidaste tu usuario o contraseña?
          </button>
          {ayuda && (
            <p className="ayuda">
              Cada estudiante y cada monitora tiene su propio usuario y clave, y los entrega el colegio.
              Escríbele a la coordinación de transporte de tu colegio y te asignan una clave nueva.
            </p>
          )}
        </form>
        {modoDemostracion && (
          <p className="aviso-demo">
            Modo demostración: escribe <b>familia</b>, <b>colegio</b> o <b>monitora</b> como usuario, con cualquier contraseña.
          </p>
        )}
      </Escena>
    </main>
  );
}
