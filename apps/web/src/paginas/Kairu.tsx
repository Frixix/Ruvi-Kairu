import { Buho } from '../componentes/Buho';
import { CambioPerfil } from '../componentes/CambioPerfil';
import { useSesion } from '../lib/sesion';

/** Las monitoras usan la app Kairu en el celular (escanear QR y enviar GPS). */
export function Kairu() {
  const { perfil, salir } = useSesion();
  return (
    <main className="portada kairu">
      <div className="portada-caja">
        <Buho kairu tamano={160} />
        <h1>Hola, {perfil?.full_name}</h1>
        <p className="lema">Kairu se usa desde el celular: ahí escaneas los carnets y la ruta envía su ubicación.</p>
        <button className="boton secundario" onClick={salir}>Salir</button>
      </div>
      <CambioPerfil destino="parent" />
    </main>
  );
}
