import { useState } from 'react';
import { Buho } from '../componentes/Buho';
import { AvisoDemo, Estado, Etiqueta } from '../componentes/Comunes';
import { Mapa } from '../componentes/Mapa';
import { avisarAusencia, misHijos, vistaHijo } from '../lib/datos';
import { formatoHora, haceCuanto, nombreJornada } from '../lib/formato';
import { useSesion } from '../lib/sesion';
import { useTiempoReal } from '../lib/tiempoReal';
import { useDatos } from '../lib/useDatos';
import type { VistaHijo } from '../lib/tipos';

const textoEvento = { boarded: 'Subió a la ruta', alighted: 'Bajó de la ruta', arrived_school: 'Llegó al colegio', no_show: 'No tomó la ruta' } as const;

function estadoActual(v: VistaHijo): { texto: string; tono: 'verde' | 'gris' | 'ambar' | 'morado' } {
  const ultimo = v.eventos.at(-1);
  if (v.ausenteHoy && !ultimo) return { texto: 'Avisaste que no toma la ruta hoy', tono: 'gris' };
  if (!ultimo) return v.viaje ? { texto: 'La ruta va en camino', tono: 'morado' } : { texto: 'La ruta aún no ha salido', tono: 'gris' };
  if (ultimo.evento === 'boarded') return { texto: `A bordo desde las ${formatoHora(ultimo.hora)}`, tono: 'verde' };
  if (ultimo.evento === 'no_show') return { texto: 'Hoy no tomó la ruta', tono: 'ambar' };
  return { texto: `${textoEvento[ultimo.evento]} a las ${formatoHora(ultimo.hora)}`, tono: 'verde' };
}

export function Familia() {
  const { perfil, salir } = useSesion();
  const hijos = useDatos(misHijos);
  const [elegido, setElegido] = useState<string | null>(null);
  const hijoId = elegido ?? hijos.datos?.[0]?.id ?? null;

  return (
    <div className="familia">
      <header className="barra">
        <div className="marca"><Buho tamano={36} /> <b>Ruvi</b></div>
        <div className="barra-derecha">
          <span className="tenue">{perfil?.full_name}</span>
          <button className="boton chico secundario" onClick={salir}>Salir</button>
        </div>
      </header>
      <main className="contenido angosto">
        <AvisoDemo />
        <Estado error={hijos.error} cargando={!hijos.datos} />
        {hijos.datos && hijos.datos.length === 0 && (
          <p className="tenue">Tu cuenta aún no tiene un estudiante asociado. Pídele al colegio que lo vincule.</p>
        )}
        {hijos.datos && hijos.datos.length > 1 && (
          <div className="pestanas">
            {hijos.datos.map((h) => (
              <button key={h.id} className={h.id === hijoId ? 'activa' : ''} onClick={() => setElegido(h.id)}>{h.nombre}</button>
            ))}
          </div>
        )}
        {hijoId && <TarjetaHijo key={hijoId} estudianteId={hijoId} />}
      </main>
    </div>
  );
}

function TarjetaHijo({ estudianteId }: { estudianteId: string }) {
  const { datos: v, error, recargar } = useDatos(() => vistaHijo(estudianteId), [estudianteId]);
  const [avisando, setAvisando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  useTiempoReal(['trip_positions', 'trips', 'trip_stop_etas', 'boarding_events'], recargar);

  if (!v) return <Estado error={error} cargando />;
  const estado = estadoActual(v);
  const paradaHijo = v.ruta?.paradas.find((p) => p.id === v.ruta?.paradaId);

  async function noVa() {
    if (!v || !confirm(`¿Confirmas que ${v.estudiante.nombre} no toma la ruta hoy?`)) return;
    setAvisando(true);
    try {
      await avisarAusencia(v.estudiante.id, null);
      setMensaje('Listo: la monitora ya sabe que hoy no toma la ruta.');
      await recargar();
    } catch (e) {
      setMensaje(e instanceof Error ? e.message : 'No se pudo enviar el aviso.');
    } finally {
      setAvisando(false);
    }
  }

  return (
    <section className="tarjeta">
      <div className="tarjeta-cabeza">
        <div>
          <h2>{v.estudiante.nombre}</h2>
          <p className="tenue">{v.estudiante.grado ? `Grado ${v.estudiante.grado} · ` : ''}{v.ruta ? `${v.ruta.nombre} · ${nombreJornada[v.ruta.jornada]}` : 'Sin ruta asignada'}</p>
        </div>
        <Etiqueta tono={estado.tono}>{estado.texto}</Etiqueta>
      </div>

      {v.ruta && (
        <div className="datos-ruta">
          <div><span className="tenue">Su parada</span><b>{paradaHijo?.nombre ?? '—'}</b></div>
          <div><span className="tenue">Llega a la parada</span><b>{formatoHora(v.viaje?.llegadaParada)}</b></div>
          <div><span className="tenue">Llega al colegio</span><b>{formatoHora(v.viaje?.llegadaColegio)}</b></div>
          <div><span className="tenue">Vehículo</span><b>{v.ruta.placa ?? '—'}</b></div>
        </div>
      )}

      {v.ruta && (
        <Mapa
          alto={360}
          paradas={v.ruta.paradas.map((p) => ({ ...p, etiqueta: p.nombre, destacada: p.id === v.ruta?.paradaId }))}
          buses={v.viaje?.posicion ? [{ id: v.viaje.id, ...v.viaje.posicion, etiqueta: v.ruta.nombre, detalle: `Ubicación ${haceCuanto(v.viaje.posicion.hora)}` }] : []}
        />
      )}
      {v.viaje?.posicion && <p className="tenue chico">Ubicación actualizada {haceCuanto(v.viaje.posicion.hora)}.</p>}

      {v.eventos.length > 0 && (
        <>
          <h3>Hoy</h3>
          <ul className="linea-tiempo">
            {v.eventos.map((e, i) => <li key={i}><b>{formatoHora(e.hora)}</b> {textoEvento[e.evento]}</li>)}
          </ul>
        </>
      )}

      {!v.ausenteHoy && v.eventos.length === 0 && (
        <button className="boton secundario" onClick={noVa} disabled={avisando}>
          {avisando ? 'Enviando…' : 'Hoy no toma la ruta'}
        </button>
      )}
      {mensaje && <p className="tenue">{mensaje}</p>}
    </section>
  );
}
