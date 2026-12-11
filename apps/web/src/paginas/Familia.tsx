import { useState } from 'react';
import { Buho } from '../componentes/Buho';
import { AvisoDemo, Estado, Etiqueta } from '../componentes/Comunes';
import { Mapa } from '../componentes/Mapa';
import { Autorizacion } from '../componentes/Autorizacion';
import { CambioPerfil } from '../componentes/CambioPerfil';
import { avisarAusencia, faltaAutorizacion, historialHijo, misHijos, vistaHijo } from '../lib/datos';
import { Juego } from './Juego';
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
  const [jugando, setJugando] = useState(false);
  const hijoId = elegido ?? hijos.datos?.[0]?.id ?? null;
  const hijo = hijos.datos?.find((h) => h.id === hijoId);
  const claveHijos = (hijos.datos ?? []).map((h) => h.id).join();
  const autorizacion = useDatos(
    () => (hijos.datos ? faltaAutorizacion(hijos.datos.map((h) => h.id)) : Promise.resolve(false)), [claveHijos]);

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
              <button key={h.id} className={h.id === hijoId ? 'activa' : ''} onClick={() => { setElegido(h.id); setJugando(false); }}>{h.nombre}</button>
            ))}
          </div>
        )}
        {hijoId && hijo && jugando && <Juego estudianteId={hijoId} nombre={hijo.nombre} alVolver={() => setJugando(false)} />}
        {hijoId && !jugando && <TarjetaHijo key={hijoId} estudianteId={hijoId} alJugar={() => setJugando(true)} />}
        {hijos.datos && autorizacion.datos && (
          <Autorizacion hijos={hijos.datos} alAceptar={autorizacion.recargar} />
        )}
      </main>
      <CambioPerfil destino="monitor" />
    </div>
  );
}

function TarjetaHijo({ estudianteId, alJugar }: { estudianteId: string; alJugar: () => void }) {
  const { datos: v, error, recargar } = useDatos(() => vistaHijo(estudianteId), [estudianteId]);
  const [avisando, setAvisando] = useState(false);
  const [verHistorial, setVerHistorial] = useState(false);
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

      <button className="tarjeta-juego" onClick={alJugar}>
        <Buho tamano={52} />
        <span><b>Juega con Ruvi</b><span className="tenue chico">Dale galletas y míralo crecer</span></span>
        <span aria-hidden="true">›</span>
      </button>

      <button className="boton secundario" onClick={() => setVerHistorial(!verHistorial)} aria-expanded={verHistorial}>
        {verHistorial ? 'Ocultar los últimos 30 días' : 'Ver los últimos 30 días'}
      </button>
      {verHistorial && <Historial estudianteId={estudianteId} />}
    </section>
  );
}

const fechaCorta = new Intl.DateTimeFormat('es-CO', { weekday: 'short', day: 'numeric', month: 'short' });
const horaCorta = (iso: string) => formatoHora(iso).replace(/\s?[ap]\.\s?m\./i, '');

/** Resume un día en dos datos: mañana (subió → llegó al colegio) y tarde (subió → bajó). */
function resumenDia(eventos: { evento: string; hora: string }[]): { texto: string; falta?: boolean }[] {
  const orden = [...eventos].sort((a, b) => a.hora.localeCompare(b.hora));
  const tramo = (nombre: string, lista: typeof orden) => {
    if (lista.length === 0) return null;
    if (lista.some((e) => e.evento === 'no_show')) return { texto: `${nombre}: no fue`, falta: true };
    const sube = lista.find((e) => e.evento === 'boarded');
    const fin = [...lista].reverse().find((e) => e.evento !== 'boarded');
    return { texto: `${nombre} ${sube ? horaCorta(sube.hora) : '—'} → ${fin ? horaCorta(fin.hora) : '—'}` };
  };
  return [
    tramo('Mañana', orden.filter((e) => new Date(e.hora).getHours() < 12)),
    tramo('Tarde', orden.filter((e) => new Date(e.hora).getHours() >= 12)),
  ].filter((x): x is { texto: string; falta?: boolean } => x !== null);
}

/** RF-13: historial de los últimos 30 días, agrupado por día. */
function Historial({ estudianteId }: { estudianteId: string }) {
  const { datos, error } = useDatos(() => historialHijo(estudianteId), [estudianteId]);
  if (!datos) return <Estado error={error} cargando />;
  if (datos.length === 0) return <p className="tenue">No hay registros en los últimos 30 días.</p>;
  const dias = new Map<string, typeof datos>();
  for (const e of datos) {
    const clave = new Date(e.hora).toDateString();
    dias.set(clave, [...(dias.get(clave) ?? []), e]);
  }
  return (
    <div className="historial">
      {[...dias.entries()].map(([clave, eventos]) => (
        <div key={clave} className="historial-dia">
          <b className="historial-fecha">{fechaCorta.format(new Date(clave))}</b>
          <span className="historial-eventos">
            {resumenDia(eventos).map((t, i) => <span key={i} className={t.falta ? 'chip falta' : 'chip'}>{t.texto}</span>)}
          </span>
        </div>
      ))}
    </div>
  );
}
