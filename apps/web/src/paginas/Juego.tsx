import { useState } from 'react';
import { Buho } from '../componentes/Buho';
import { Estado } from '../componentes/Comunes';
import { darGalleta, mascotaDe, type Mascota } from '../lib/datos';
import { useDatos } from '../lib/useDatos';

const POR_NIVEL = 5;
const POR_DIA = 10;

/** Minijuego (RF-27, RF-28): darle galletas a Ruvi. Cada 5 sube de nivel y crece. Sin anuncios ni compras. */
export function Juego({ estudianteId, nombre, alVolver }: { estudianteId: string; nombre: string; alVolver: () => void }) {
  const { datos, error } = useDatos(() => mascotaDe(estudianteId), [estudianteId]);
  const [local, setLocal] = useState<Mascota | null>(null);
  const [comiendo, setComiendo] = useState(false);
  const [fallo, setFallo] = useState<string | null>(null);
  const m = local ?? datos;

  if (!m) return <Estado error={error} cargando />;
  const nivel = Math.floor(m.xp / POR_NIVEL) + 1;
  const enNivel = m.xp % POR_NIVEL;
  const escala = Math.min(0.7 + (nivel - 1) * 0.08, 1.15);
  const mensaje = m.galletas === 0 ? '¡Ruvi está lleno!'
    : comiendo ? '¡Ñam, gracias!'
    : enNivel === 0 && m.xp > 0 ? '¡Ruvi creció!' : 'Ruvi tiene hambre';

  async function dar() {
    if (comiendo || !m || m.galletas === 0) return;
    setFallo(null);
    setComiendo(true);
    try { setLocal(await darGalleta(estudianteId)); }
    catch { setFallo('No se pudo dar la galleta. Revisa la conexión.'); }
    window.setTimeout(() => setComiendo(false), 650);
  }

  return (
    <section className="tarjeta juego">
      <div className="tarjeta-cabeza">
        <button className="boton chico secundario" onClick={alVolver}>Volver</button>
        <span className="etiqueta morado">Nivel {nivel}</span>
      </div>
      <h2 aria-live="polite">{mensaje}</h2>
      <p className="tenue chico">El Ruvi de {nombre}</p>
      <div className="juego-escenario">
        <div className={comiendo ? 'juego-buho comiendo' : 'juego-buho'} style={{ transform: `scale(${escala})` }}>
          <Buho tamano={210} />
        </div>
        {comiendo && <span className="juego-corazon" aria-hidden="true">+1 ♥</span>}
      </div>
      <div className="juego-barra">
        <div className="titulo chico"><span>Crecimiento</span><span>{enNivel} de {POR_NIVEL} para el nivel {nivel + 1}</span></div>
        <div className="barra-progreso" role="progressbar" aria-valuemin={0} aria-valuemax={POR_NIVEL} aria-valuenow={enNivel}>
          <div style={{ width: `${(enNivel / POR_NIVEL) * 100}%` }} />
        </div>
      </div>
      {m.galletas > 0
        ? <button className="boton galleta" onClick={dar} disabled={comiendo}>Dar galleta</button>
        : <p className="lleno">Ruvi ya comió suficiente hoy. ¡Vuelve mañana!</p>}
      {fallo && <p className="error">{fallo}</p>}
      <p className="tenue chico centro-texto">{m.galletas} de {POR_DIA} galletas hoy · sin anuncios y sin compras</p>
    </section>
  );
}
