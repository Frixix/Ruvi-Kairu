import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Buho } from '../componentes/Buho';
import { AvisoDemo, Estado, Etiqueta, Tabla } from '../componentes/Comunes';
import { Mapa } from '../componentes/Mapa';
import { asistenciaDelDia, estudiantes, novedadesDeHoy, paradasDeRuta, rutasEnVivo } from '../lib/datos';
import { fechaDeHoy, formatoHora, haceCuanto, nombreJornada, nombreNovedad } from '../lib/formato';
import { NuevoEstudiante } from './ColegioGestion';
import { useSesion } from '../lib/sesion';
import { useTiempoReal } from '../lib/tiempoReal';
import { useDatos } from '../lib/useDatos';

const secciones = [
  { a: '/colegio', texto: 'En vivo', icono: '📍' },
  { a: '/colegio/rutas', texto: 'Rutas y paradas', icono: '🛣️' },
  { a: '/colegio/estudiantes', texto: 'Estudiantes', icono: '🎒' },
  { a: '/colegio/cuentas', texto: 'Cuentas', icono: '🔑' },
  { a: '/colegio/carnets', texto: 'Carnets QR', icono: '🪪' },
  { a: '/colegio/asistencia', texto: 'Asistencia', icono: '✅' },
  { a: '/colegio/novedades', texto: 'Novedades', icono: '⚠️' },
];

/** Panel del colegio (RF-16 a RF-21): monitoreo en vivo, estudiantes, asistencia y novedades. */
export function Colegio() {
  const { perfil, salir } = useSesion();
  return (
    <div className="panel">
      <aside className="lateral">
        <div className="marca"><Buho tamano={40} /> <b>Ruvi</b><span className="tenue chico">Colegio</span></div>
        <nav>
          {secciones.map((s) => (
            <NavLink key={s.a} to={s.a} end>
              <span aria-hidden>{s.icono}</span> {s.texto}
            </NavLink>
          ))}
        </nav>
        <div className="lateral-pie">
          <span className="tenue chico">{perfil?.full_name}</span>
          <button className="boton chico secundario" onClick={salir}>Salir</button>
        </div>
      </aside>
      <main className="contenido">
        <AvisoDemo />
        <Outlet />
      </main>
    </div>
  );
}

export function EnVivo() {
  const { datos, error, recargar } = useDatos(rutasEnVivo);
  useTiempoReal(['trip_positions', 'trips', 'boarding_events'], recargar);
  const [rutaVista, setRutaVista] = useState<string | null>(null);
  const paradas = useDatos(() => (rutaVista ? paradasDeRuta(rutaVista) : Promise.resolve([])), [rutaVista]);

  const enCamino = datos?.filter((r) => r.viaje) ?? [];
  const buses = enCamino.flatMap((r) => r.viaje?.posicion
    ? [{ id: r.id, ...r.viaje.posicion, etiqueta: r.nombre, detalle: `${r.viaje.aBordo} a bordo · ${haceCuanto(r.viaje.posicion.hora)}` }]
    : []);

  return (
    <>
      <div className="titulo">
        <h1>Rutas en vivo</h1>
        {datos && <span className="tenue">{enCamino.length} de {datos.length} en camino</span>}
      </div>
      <Estado error={error} cargando={!datos} />
      {datos && (
        <>
          <Mapa buses={buses} paradas={(paradas.datos ?? []).map((p) => ({ ...p, etiqueta: `${p.orden}. ${p.nombre}` }))} />
          <Tabla
            columnas={['Ruta', 'Monitora', 'Vehículo', 'A bordo', 'Llega al colegio', 'Último reporte', 'Estado', '']}
            vacio="Aún no hay rutas creadas."
            filas={datos.map((r) => [
              <b>{r.nombre}</b>,
              r.monitora ?? '—',
              r.placa ?? '—',
              r.viaje ? `${r.viaje.aBordo} de ${r.inscritos}` : `0 de ${r.inscritos}`,
              formatoHora(r.viaje?.llegadaColegio),
              r.viaje?.posicion ? haceCuanto(r.viaje.posicion.hora) : '—',
              r.viaje ? <Etiqueta tono="verde">En camino · {nombreJornada[r.viaje.jornada]}</Etiqueta> : <Etiqueta tono="gris">Sin iniciar</Etiqueta>,
              <button className="boton chico secundario" onClick={() => setRutaVista(rutaVista === r.id ? null : r.id)}>
                {rutaVista === r.id ? 'Ocultar paradas' : 'Ver paradas'}
              </button>,
            ])}
          />
        </>
      )}
    </>
  );
}

export function Estudiantes() {
  const { datos, error, recargar } = useDatos(estudiantes);
  const [buscar, setBuscar] = useState('');
  const [nuevo, setNuevo] = useState(false);
  const filtrados = (datos ?? []).filter((e) => e.nombre.toLowerCase().includes(buscar.trim().toLowerCase()));
  return (
    <>
      <div className="titulo">
        <h1>Estudiantes</h1>
        <span className="acciones">
          <input className="buscar" placeholder="Buscar por nombre" value={buscar} onChange={(e) => setBuscar(e.target.value)} />
          <button className="boton chico" onClick={() => setNuevo(true)}>Nuevo estudiante</button>
        </span>
      </div>
      {nuevo && <NuevoEstudiante alTerminar={async () => { setNuevo(false); await recargar(); }} />}
      <Estado error={error} cargando={!datos} />
      {datos && (
        <Tabla
          columnas={['Nombre', 'Grado', 'Ruta', 'Parada', 'Jornada']}
          vacio="No hay estudiantes que coincidan."
          filas={filtrados.map((e) => [
            <b>{e.nombre}</b>,
            e.grado ?? '—',
            e.rutas.map((r) => r.ruta).filter((x, i, a) => a.indexOf(x) === i).join(', ') || '—',
            e.rutas.map((r) => r.parada).filter((x, i, a) => a.indexOf(x) === i).join(', ') || '—',
            e.rutas.map((r) => nombreJornada[r.jornada]).join(' y ') || '—',
          ])}
        />
      )}
    </>
  );
}

/** Convierte la asistencia en un CSV que abre Excel (separado por punto y coma, con BOM). */
function descargarCsv(fecha: string, filas: { estudiante: string; ruta: string; subio: string | null; bajo: string | null; colegio: string | null; noAbordo: boolean }[]) {
  const celda = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const lineas = [
    ['Fecha', 'Estudiante', 'Ruta', 'Subió', 'Bajó', 'Llegó al colegio', 'No abordó'].map(celda).join(';'),
    ...filas.map((a) => [fecha, a.estudiante, a.ruta, formatoHora(a.subio), formatoHora(a.bajo), formatoHora(a.colegio), a.noAbordo ? 'Sí' : 'No'].map(celda).join(';')),
  ];
  const url = URL.createObjectURL(new Blob(['\uFEFF' + lineas.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `asistencia-ruta-${fecha}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function Asistencia() {
  const [fecha, setFecha] = useState(fechaDeHoy());
  const esHoy = fecha === fechaDeHoy();
  const { datos, error, recargar } = useDatos(() => asistenciaDelDia(fecha), [fecha]);
  useTiempoReal(['boarding_events'], () => { if (esHoy) recargar(); }, 15000);
  return (
    <>
      <div className="titulo">
        <h1>{esHoy ? 'Asistencia de hoy' : 'Asistencia'}</h1>
        <span className="acciones">
          <label className="chico tenue">Día <input type="date" value={fecha} max={fechaDeHoy()} onChange={(e) => e.target.value && setFecha(e.target.value)} /></label>
          <button className="boton chico secundario" disabled={!datos?.length} onClick={() => datos && descargarCsv(fecha, datos)}>Descargar Excel (CSV)</button>
        </span>
      </div>
      <Estado error={error} cargando={!datos} />
      {datos && (
        <>
          <span className="tenue">{datos.filter((a) => a.subio).length} estudiantes registrados</span>
          <Tabla
            columnas={['Estudiante', 'Ruta', 'Subió', 'Bajó', 'Llegó al colegio']}
            vacio={esHoy ? 'Hoy aún no hay registros de subida.' : 'Ese día no hubo registros.'}
            filas={datos.map((a) => [
              <b>{a.estudiante}</b>,
              a.ruta,
              a.noAbordo && !a.subio ? <Etiqueta tono="ambar">No abordó</Etiqueta> : formatoHora(a.subio),
              formatoHora(a.bajo),
              formatoHora(a.colegio),
            ])}
          />
        </>
      )}
    </>
  );
}

export function Novedades() {
  const { datos, error, recargar } = useDatos(novedadesDeHoy);
  useTiempoReal(['incidents'], recargar, 15000);
  return (
    <>
      <div className="titulo"><h1>Novedades de hoy</h1></div>
      <Estado error={error} cargando={!datos} />
      {datos && (
        <Tabla
          columnas={['Hora', 'Ruta', 'Tipo', 'Mensaje', 'Reportó']}
          vacio="Sin novedades hoy."
          filas={datos.map((n) => [
            formatoHora(n.hora),
            n.ruta,
            <Etiqueta tono={n.tipo === 'accident' ? 'rojo' : 'ambar'}>{nombreNovedad[n.tipo] ?? n.tipo}</Etiqueta>,
            n.mensaje,
            n.autor,
          ])}
        />
      )}
    </>
  );
}
