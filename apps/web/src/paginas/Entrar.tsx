import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { BuhoConLuna } from '../componentes/Buho';
import { inicioDeRol, useSesion } from '../lib/sesion';
import { modoDemostracion } from '../lib/supabase';

export function Entrar() {
  const { perfil, entrar } = useSesion();
  const ir = useNavigate();
  const [usuario, setUsuario] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  if (perfil) return <Navigate to={inicioDeRol(perfil.role)} replace />;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      const p = await entrar(usuario, clave);
      ir(inicioDeRol(p.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos iniciar sesión.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="portada">
      <div className="portada-caja">
        <BuhoConLuna tamano={200} />
        <h1>Ruvi</h1>
        <p className="lema">La ruta escolar, en vivo</p>
        <form onSubmit={enviar} className="formulario">
          <label>
            Usuario
            <input value={usuario} onChange={(e) => setUsuario(e.target.value)} autoComplete="username"
              autoCapitalize="none" placeholder="ej. juan.perez" />
          </label>
          <label>
            Contraseña
            <input type="password" value={clave} onChange={(e) => setClave(e.target.value)} autoComplete="current-password" />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="boton" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
        </form>
        <p className="pie-portada">Familias y colegio entran con el usuario que les dio el colegio.</p>
        {modoDemostracion && (
          <p className="aviso-demo">
            Modo demostración: escribe <b>colegio</b> para ver el panel o <b>familia</b> para ver la vista de la familia, con cualquier contraseña.
          </p>
        )}
      </div>
    </main>
  );
}
