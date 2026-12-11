import { useState } from 'react';
import { aceptarAutorizacion } from '../lib/datos';
import { useSesion } from '../lib/sesion';

/**
 * RF-15: autorización de tratamiento de datos (Ley 1581 de 2012), la primera vez que entra la familia.
 * BORRADOR: el texto definitivo lo debe revisar un abogado antes del piloto.
 */
export function Autorizacion({ hijos, alAceptar }: { hijos: { id: string; nombre: string }[]; alAceptar: () => void }) {
  const { salir } = useSesion();
  const [acepto, setAcepto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nombres = hijos.map((h) => h.nombre).join(' y ') || 'tu hijo';

  async function aceptar() {
    setGuardando(true);
    setError(null);
    try { await aceptarAutorizacion(hijos.map((h) => h.id)); alAceptar(); }
    catch (e) { setError(e instanceof Error ? e.message : 'No se pudo guardar. Intenta de nuevo.'); setGuardando(false); }
  }

  return (
    <div className="velo" role="dialog" aria-modal="true" aria-labelledby="autorizacion-titulo">
      <section className="tarjeta autorizacion">
        <h2 id="autorizacion-titulo">Antes de empezar</h2>
        <p>Para mostrarte la ruta de <b>{nombres}</b>, Ruvi necesita tu autorización como acudiente.</p>
        <div className="autorizacion-texto">
          <p>Autorizo al colegio, como responsable, y a Frixmoon, como encargado, a tratar estos datos de {nombres}:</p>
          <ul>
            <li>Nombre, grado, ruta y parada.</li>
            <li>Hora en que sube y baja de la ruta, registrada con el código QR de su carnet.</li>
            <li>Ubicación del vehículo de la ruta, solo mientras el recorrido está activo.</li>
          </ul>
          <p>La única finalidad es su seguridad en el transporte escolar. La ubicación del vehículo se borra a los 90 días y nadie más que su acudiente y el colegio ve estos datos.</p>
          <p>Puedo conocer, actualizar, rectificar o pedir que se borren los datos, y retirar esta autorización, escribiendo a la coordinación del colegio (Ley 1581 de 2012).</p>
        </div>
        <label className="casilla">
          <input type="checkbox" checked={acepto} onChange={(e) => setAcepto(e.target.checked)} />
          Leí y acepto el tratamiento de los datos de {nombres}.
        </label>
        {error && <p className="error">{error}</p>}
        <div className="acciones">
          <button className="boton" disabled={!acepto || guardando} onClick={aceptar}>{guardando ? 'Guardando…' : 'Aceptar y continuar'}</button>
          <button className="boton secundario" onClick={salir}>Ahora no</button>
        </div>
      </section>
    </div>
  );
}
