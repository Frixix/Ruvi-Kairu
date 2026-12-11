import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { inicioDeRol, ProveedorSesion, useSesion } from './lib/sesion';
import type { Rol } from './lib/tipos';
import { Entrar } from './paginas/Entrar';
import { Asistencia, Colegio, EnVivo, Estudiantes, Novedades } from './paginas/Colegio';
import { Carnets, Cuentas, Rutas } from './paginas/ColegioGestion';
import { Familia } from './paginas/Familia';
import { Kairu } from './paginas/Kairu';

/** Solo deja pasar a las cuentas con alguno de estos roles. */
function Protegida({ roles, children }: { roles: Rol[]; children: ReactNode }) {
  const { cargando, perfil } = useSesion();
  if (cargando) return <p className="tenue centro">Cargando…</p>;
  if (!perfil) return <Navigate to="/" replace />;
  if (!roles.includes(perfil.role)) return <Navigate to={inicioDeRol(perfil.role)} replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <ProveedorSesion>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Entrar />} />
          <Route path="/colegio" element={<Protegida roles={['admin', 'coordinator']}><Colegio /></Protegida>}>
            <Route index element={<EnVivo />} />
            <Route path="rutas" element={<Rutas />} />
            <Route path="estudiantes" element={<Estudiantes />} />
            <Route path="cuentas" element={<Cuentas />} />
            <Route path="carnets" element={<Carnets />} />
            <Route path="asistencia" element={<Asistencia />} />
            <Route path="novedades" element={<Novedades />} />
          </Route>
          <Route path="/familia" element={<Protegida roles={['parent']}><Familia /></Protegida>} />
          <Route path="/kairu" element={<Protegida roles={['monitor']}><Kairu /></Protegida>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ProveedorSesion>
  );
}
