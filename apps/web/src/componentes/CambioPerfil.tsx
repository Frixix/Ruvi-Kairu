import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSesion } from '../lib/sesion';
import { modoDemostracion } from '../lib/supabase';
import { Buho } from './Buho';

/**
 * Botón con el búho del otro perfil, fijo abajo (RF-26).
 * En Ruvi muestra a Kairu (verde) y en Kairu muestra a Ruvi (morado).
 * Cambiar siempre pide usuario y contraseña de la cuenta destino, y comprueba su rol.
 */
export function CambioPerfil({ destino }: { destino: 'parent' | 'monitor' }) {
  const { entrar } = useSesion();
  const ir = useNavigate();
  const [abierto, setAbierto] = useState(false);
  const [usuario, setUsuario] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const kairu = destino === 'monitor';
  const nombre = kairu ? 'Kairu' : 'Ruvi';

  function cerrar() {
    setAbierto(false);
    setUsuario('');
    setClave('');
    setError(null);
  }

  async function cambiar(e: FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const p = await entrar(usuario, clave, destino);
      // La portada juega la entrada (bosque, luna y ruta) con el color del nuevo perfil.
      ir('/', { replace: true, state: { viaje: p.role } });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cambiar de perfil.');
      setEnviando(false);
    }
  }

  return (
    <>
      <button className={kairu ? 'cambio-perfil kairu' : 'cambio-perfil'} onClick={() => setAbierto(true)}
        aria-label={`Cambiar al perfil ${kairu ? 'de conductor (Kairu)' : 'de estudiante (Ruvi)'}`}>
        <Buho kairu={kairu} tamano={40} />
        <span><span className="chico">Cambiar a</span><b>{nombre}</b></span>
      </button>

      {abierto && (
        <div className="velo" role="dialog" aria-modal="true" aria-labelledby="cambio-titulo">
          <form className={kairu ? 'tarjeta cambio-caja kairu' : 'tarjeta cambio-caja'} onSubmit={cambiar}>
            <div className="cambio-cabeza">
              <Buho kairu={kairu} tamano={64} />
              <div>
                <h2 id="cambio-titulo">Entrar como {kairu ? 'conductor' : 'estudiante'}</h2>
                <p className="tenue chico">
                  {kairu
                    ? 'Cada monitora o conductor tiene su propio usuario y contraseña, asignados por el colegio.'
                    : 'Cada estudiante tiene su propio usuario y contraseña. Solo verás la ruta de tu hijo.'}
                </p>
              </div>
            </div>
            <label>Usuario
              <input autoFocus value={usuario} onChange={(e) => setUsuario(e.target.value)} autoComplete="username"
                autoCapitalize="none" spellCheck={false} placeholder={kairu ? 'ej. carolina.m' : 'ej. juan.perez'} />
            </label>
            <label>Contraseña
              <input type="password" value={clave} onChange={(e) => setClave(e.target.value)} autoComplete="current-password" />
            </label>
            {modoDemostracion && <p className="tenue chico">Modo demostración: cualquier usuario y contraseña funcionan.</p>}
            {error && <p className="error" role="alert">{error}</p>}
            <div className="acciones">
              <button className="boton" disabled={enviando}>{enviando ? 'Entrando…' : `Entrar a ${nombre}`}</button>
              <button type="button" className="boton secundario" onClick={cerrar}>Cancelar</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
