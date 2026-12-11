import { useEffect, useState, type FormEvent } from 'react';
import QRCode from 'qrcode';
import { Buho } from '../componentes/Buho';
import { Estado, Etiqueta, Tabla } from '../componentes/Comunes';
import { Mapa } from '../componentes/Mapa';
import { estudiantes, paradasDeRuta } from '../lib/datos';
import { nombreJornada } from '../lib/formato';
import {
  agregarParada, borrarParada, crearCuenta, crearEstudiante, emitirCarnets, guardarRuta, listaCuentas,
  listaMonitoras, listaRutas, moverParada, restablecerClave, sugerirUsuario,
  type Carnet, type Credencial, type RutaAdmin,
} from '../lib/gestion';
import type { Jornada, Punto } from '../lib/tipos';
import { useDatos } from '../lib/useDatos';

const mensajeDe = (e: unknown) => (e instanceof Error ? e.message : 'Algo salió mal. Intenta de nuevo.');

// ---------------------------------------------------------------- Credenciales para entregar

/** Muestra usuario y clave una sola vez, listos para copiar o imprimir y entregar. */
export function CajaCredencial({ c, alCerrar }: { c: Credencial; alCerrar: () => void }) {
  const texto = `Ruvi · ruta.educokrea.com\nNombre: ${c.nombre}\nUsuario: ${c.usuario}\nContraseña: ${c.clave}`;
  return (
    <div className="credencial" role="status">
      <div>
        <b>Entrega estos datos a {c.nombre}</b>
        <p className="tenue chico">La contraseña solo se muestra ahora. Si se pierde, genera una nueva.</p>
      </div>
      <dl>
        <dt>Usuario</dt><dd><code>{c.usuario}</code></dd>
        <dt>Contraseña</dt><dd><code>{c.clave}</code></dd>
      </dl>
      <div className="acciones">
        <button className="boton chico" onClick={() => navigator.clipboard?.writeText(texto)}>Copiar</button>
        <button className="boton chico secundario" onClick={() => window.print()}>Imprimir</button>
        <button className="boton chico secundario" onClick={alCerrar}>Listo</button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Rutas y paradas (RF-16)

export function Rutas() {
  const rutas = useDatos(listaRutas);
  const monitoras = useDatos(listaMonitoras);
  const [elegida, setElegida] = useState<string | null>(null);
  const [editando, setEditando] = useState<RutaAdmin | 'nueva' | null>(null);
  const ruta = rutas.datos?.find((r) => r.id === elegida) ?? null;

  return (
    <>
      <div className="titulo">
        <h1>Rutas y paradas</h1>
        <button className="boton chico" onClick={() => setEditando('nueva')}>Nueva ruta</button>
      </div>
      <Estado error={rutas.error} cargando={!rutas.datos} />
      {editando && (
        <FormRuta
          ruta={editando === 'nueva' ? null : editando}
          monitoras={monitoras.datos ?? []}
          alTerminar={async () => { setEditando(null); await rutas.recargar(); }}
        />
      )}
      {rutas.datos && (
        <Tabla
          columnas={['Ruta', 'Vehículo', 'Conductor', 'Monitora', 'Paradas', '']}
          vacio="Aún no hay rutas. Crea la primera."
          filas={rutas.datos.map((r) => [
            <b>{r.nombre}</b>, r.placa ?? '—', r.conductor ?? '—', r.monitora ?? <span className="tenue">Sin asignar</span>,
            r.paradas,
            <span className="acciones">
              <button className="boton chico" onClick={() => setElegida(elegida === r.id ? null : r.id)}>
                {elegida === r.id ? 'Cerrar' : 'Paradas'}
              </button>
              <button className="boton chico secundario" onClick={() => setEditando(r)}>Editar</button>
            </span>,
          ])}
        />
      )}
      {ruta && <EditorParadas key={ruta.id} ruta={ruta} alCambiar={rutas.recargar} />}
    </>
  );
}

function FormRuta({ ruta, monitoras, alTerminar }: {
  ruta: RutaAdmin | null; monitoras: { id: string; nombre: string }[]; alTerminar: () => void;
}) {
  const [nombre, setNombre] = useState(ruta?.nombre ?? '');
  const [placa, setPlaca] = useState(ruta?.placa ?? '');
  const [conductor, setConductor] = useState(ruta?.conductor ?? '');
  const [monitoraId, setMonitoraId] = useState(ruta?.monitoraId ?? '');
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    try {
      await guardarRuta({ id: ruta?.id, nombre, placa, conductor, monitoraId: monitoraId || null });
      alTerminar();
    } catch (err) { setError(mensajeDe(err)); setGuardando(false); }
  }

  return (
    <form className="tarjeta form-grilla" onSubmit={guardar}>
      <h2>{ruta ? `Editar ${ruta.nombre}` : 'Nueva ruta'}</h2>
      <label>Nombre<input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ruta 4" required /></label>
      <label>Placa del vehículo<input value={placa} onChange={(e) => setPlaca(e.target.value.toUpperCase())} placeholder="ABC 123" /></label>
      <label>Conductor<input value={conductor} onChange={(e) => setConductor(e.target.value)} placeholder="Nombre del conductor" /></label>
      <label>Monitora
        <select value={monitoraId} onChange={(e) => setMonitoraId(e.target.value)}>
          <option value="">Sin asignar</option>
          {monitoras.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
        </select>
      </label>
      {monitoras.length === 0 && <p className="tenue chico ancho">Primero crea la cuenta de la monitora en <b>Cuentas</b>.</p>}
      {error && <p className="error ancho">{error}</p>}
      <div className="acciones ancho">
        <button className="boton" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
        <button type="button" className="boton secundario" onClick={alTerminar}>Cancelar</button>
      </div>
    </form>
  );
}

function EditorParadas({ ruta, alCambiar }: { ruta: RutaAdmin; alCambiar: () => void }) {
  const paradas = useDatos(() => paradasDeRuta(ruta.id), [ruta.id]);
  const [punto, setPunto] = useState<Punto | null>(null);
  const [nombre, setNombre] = useState('');
  const [error, setError] = useState<string | null>(null);
  const lista = paradas.datos ?? [];

  async function hacer(accion: () => Promise<unknown>) {
    setError(null);
    try { await accion(); await paradas.recargar(); alCambiar(); } catch (e) { setError(mensajeDe(e)); }
  }

  async function guardar(e: FormEvent) {
    e.preventDefault();
    if (!punto) return;
    await hacer(() => agregarParada(ruta.id, nombre, punto, lista));
    setPunto(null);
    setNombre('');
  }

  return (
    <section className="tarjeta">
      <div className="tarjeta-cabeza">
        <div>
          <h2>Paradas de {ruta.nombre}</h2>
          <p className="tenue chico">Haz clic en el mapa donde el bus recoge a los estudiantes. La última parada suele ser el colegio.</p>
        </div>
      </div>
      <Mapa alto={380} alClic={setPunto} nueva={punto}
        paradas={lista.map((p) => ({ ...p, etiqueta: `${p.orden}. ${p.nombre}` }))} />
      {punto && (
        <form className="fila-form" onSubmit={guardar}>
          <label className="crece">Nombre de la parada
            <input autoFocus value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="ej. Las Acacias, Cra 7 con 45" />
          </label>
          <button className="boton">Agregar parada</button>
          <button type="button" className="boton secundario" onClick={() => setPunto(null)}>Cancelar</button>
        </form>
      )}
      {error && <p className="error">{error}</p>}
      <ol className="lista-paradas">
        {lista.map((p, i) => (
          <li key={p.id}>
            <span><b>{p.orden}.</b> {p.nombre}</span>
            <span className="acciones">
              <button className="boton chico secundario" disabled={i === 0} aria-label={`Subir ${p.nombre}`}
                onClick={() => hacer(() => moverParada(ruta.id, p, lista[i - 1]))}>Subir</button>
              <button className="boton chico secundario" disabled={i === lista.length - 1} aria-label={`Bajar ${p.nombre}`}
                onClick={() => hacer(() => moverParada(ruta.id, p, lista[i + 1]))}>Bajar</button>
              <button className="boton chico peligro" onClick={() => confirm(`¿Borrar la parada ${p.nombre}?`) && hacer(() => borrarParada(ruta.id, p.id))}>Borrar</button>
            </span>
          </li>
        ))}
        {lista.length === 0 && <li className="tenue">Esta ruta aún no tiene paradas.</li>}
      </ol>
    </section>
  );
}

// ---------------------------------------------------------------- Nuevo estudiante con cuenta de familia (RF-17, RF-25)

export function NuevoEstudiante({ alTerminar }: { alTerminar: () => void }) {
  const rutas = useDatos(listaRutas);
  const [nombre, setNombre] = useState('');
  const [grado, setGrado] = useState('');
  const [rutaId, setRutaId] = useState('');
  const [paradaId, setParadaId] = useState('');
  const [jornada, setJornada] = useState<'ambas' | Jornada>('ambas');
  const [conCuenta, setConCuenta] = useState(true);
  const [acudiente, setAcudiente] = useState('');
  const [usuario, setUsuario] = useState('');
  const [usuarioTocado, setUsuarioTocado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [credencial, setCredencial] = useState<Credencial | null>(null);
  const paradas = useDatos(() => (rutaId ? paradasDeRuta(rutaId) : Promise.resolve([])), [rutaId]);

  useEffect(() => { if (!usuarioTocado) setUsuario(sugerirUsuario(nombre)); }, [nombre, usuarioTocado]);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    try {
      const id = await crearEstudiante({
        nombre, grado, rutaId: rutaId || null, paradaId: paradaId || null,
        jornadas: jornada === 'ambas' ? ['morning', 'afternoon'] : [jornada],
      });
      if (conCuenta) {
        setCredencial(await crearCuenta({ rol: 'parent', nombre: acudiente.trim() || `Familia de ${nombre.trim()}`, usuario, estudianteId: id }));
      } else {
        alTerminar();
      }
    } catch (err) { setError(mensajeDe(err)); }
    setGuardando(false);
  }

  if (credencial) return <CajaCredencial c={credencial} alCerrar={alTerminar} />;

  return (
    <form className="tarjeta form-grilla" onSubmit={guardar}>
      <h2>Nuevo estudiante</h2>
      <label>Nombre completo<input value={nombre} onChange={(e) => setNombre(e.target.value)} required /></label>
      <label>Grado<input value={grado} onChange={(e) => setGrado(e.target.value)} placeholder="5.°" /></label>
      <label>Ruta
        <select value={rutaId} onChange={(e) => { setRutaId(e.target.value); setParadaId(''); }}>
          <option value="">Sin ruta por ahora</option>
          {(rutas.datos ?? []).map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
        </select>
      </label>
      <label>Parada
        <select value={paradaId} onChange={(e) => setParadaId(e.target.value)} disabled={!rutaId}>
          <option value="">{rutaId ? 'Elige la parada' : 'Primero elige la ruta'}</option>
          {(paradas.datos ?? []).map((p) => <option key={p.id} value={p.id}>{p.orden}. {p.nombre}</option>)}
        </select>
      </label>
      <label>Jornada
        <select value={jornada} onChange={(e) => setJornada(e.target.value as typeof jornada)} disabled={!rutaId}>
          <option value="ambas">Mañana y tarde</option>
          <option value="morning">Solo mañana</option>
          <option value="afternoon">Solo tarde</option>
        </select>
      </label>
      <label className="casilla ancho">
        <input type="checkbox" checked={conCuenta} onChange={(e) => setConCuenta(e.target.checked)} />
        Crear de una vez la cuenta de la familia (usuario y contraseña para Ruvi)
      </label>
      {conCuenta && (
        <>
          <label>Nombre del acudiente<input value={acudiente} onChange={(e) => setAcudiente(e.target.value)} placeholder="Opcional" /></label>
          <label>Usuario
            <input value={usuario} onChange={(e) => { setUsuarioTocado(true); setUsuario(e.target.value.toLowerCase()); }}
              autoCapitalize="none" spellCheck={false} required />
          </label>
        </>
      )}
      {error && <p className="error ancho">{error}</p>}
      <div className="acciones ancho">
        <button className="boton" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar estudiante'}</button>
        <button type="button" className="boton secundario" onClick={alTerminar}>Cancelar</button>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------- Cuentas (RF-25)

export function Cuentas() {
  const { datos, error, recargar } = useDatos(listaCuentas);
  const [credencial, setCredencial] = useState<Credencial | null>(null);
  const [nueva, setNueva] = useState(false);
  const [fallo, setFallo] = useState<string | null>(null);

  async function nuevaClave(id: string, nombre: string) {
    if (!confirm(`¿Generar una contraseña nueva para ${nombre}? La anterior deja de funcionar.`)) return;
    setFallo(null);
    try { setCredencial(await restablecerClave(id)); } catch (e) { setFallo(mensajeDe(e)); }
  }

  return (
    <>
      <div className="titulo">
        <h1>Cuentas</h1>
        <button className="boton chico" onClick={() => { setNueva(true); setCredencial(null); }}>Nueva monitora</button>
      </div>
      <p className="tenue">Cada familia y cada monitora tiene su propio usuario y contraseña. Las cuentas de familia se crean al registrar al estudiante.</p>
      {nueva && <NuevaMonitora alTerminar={async (c) => { setNueva(false); if (c) setCredencial(c); await recargar(); }} />}
      {credencial && <CajaCredencial c={credencial} alCerrar={() => setCredencial(null)} />}
      {fallo && <p className="error">{fallo}</p>}
      <Estado error={error} cargando={!datos} />
      {datos && (
        <Tabla
          columnas={['Nombre', 'Usuario', 'Perfil', 'Estudiantes', '']}
          vacio="Aún no hay cuentas."
          filas={datos.map((c) => [
            <b>{c.nombre}</b>,
            <code>{c.usuario ?? '—'}</code>,
            c.rol === 'monitor' ? <Etiqueta tono="verde">Monitora · Kairu</Etiqueta> : <Etiqueta tono="morado">Familia · Ruvi</Etiqueta>,
            c.hijos.join(', ') || '—',
            <button className="boton chico secundario" onClick={() => nuevaClave(c.id, c.nombre)}>Nueva contraseña</button>,
          ])}
        />
      )}
    </>
  );
}

function NuevaMonitora({ alTerminar }: { alTerminar: (c: Credencial | null) => void }) {
  const [nombre, setNombre] = useState('');
  const [usuario, setUsuario] = useState('');
  const [tocado, setTocado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  useEffect(() => { if (!tocado) setUsuario(sugerirUsuario(nombre)); }, [nombre, tocado]);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    try { alTerminar(await crearCuenta({ rol: 'monitor', nombre, usuario })); }
    catch (err) { setError(mensajeDe(err)); setGuardando(false); }
  }

  return (
    <form className="tarjeta form-grilla" onSubmit={guardar}>
      <h2>Nueva monitora</h2>
      <label>Nombre completo<input value={nombre} onChange={(e) => setNombre(e.target.value)} required /></label>
      <label>Usuario
        <input value={usuario} onChange={(e) => { setTocado(true); setUsuario(e.target.value.toLowerCase()); }}
          autoCapitalize="none" spellCheck={false} required />
      </label>
      {error && <p className="error ancho">{error}</p>}
      <div className="acciones ancho">
        <button className="boton" disabled={guardando}>{guardando ? 'Creando…' : 'Crear cuenta'}</button>
        <button type="button" className="boton secundario" onClick={() => alTerminar(null)}>Cancelar</button>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------- Carnets con QR (RF-18, RF-23)

export function Carnets() {
  const lista = useDatos(estudiantes);
  const [elegidos, setElegidos] = useState<Set<string>>(new Set());
  const [carnets, setCarnets] = useState<(Carnet & { qr: string })[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [generando, setGenerando] = useState(false);
  const todos = lista.datos ?? [];

  function alternar(id: string) {
    const s = new Set(elegidos);
    if (s.has(id)) s.delete(id); else s.add(id);
    setElegidos(s);
  }

  async function generar() {
    if (!confirm(`Se generan ${elegidos.size} carnets nuevos. Los carnets anteriores de esos estudiantes dejan de funcionar. ¿Continuar?`)) return;
    setGenerando(true);
    setError(null);
    try {
      const emitidos = await emitirCarnets([...elegidos]);
      setCarnets(await Promise.all(emitidos.map(async (c) => ({
        ...c, qr: await QRCode.toDataURL(c.codigo, { margin: 1, width: 240, errorCorrectionLevel: 'M' }),
      }))));
    } catch (e) { setError(mensajeDe(e)); }
    setGenerando(false);
  }

  if (carnets) {
    return (
      <>
        <div className="titulo no-imprimir">
          <h1>Carnets listos</h1>
          <span className="acciones">
            <button className="boton chico" onClick={() => window.print()}>Imprimir</button>
            <button className="boton chico secundario" onClick={() => { setCarnets(null); setElegidos(new Set()); }}>Volver</button>
          </span>
        </div>
        <p className="tenue no-imprimir">Imprime en cartulina, recorta y pega cada código en el carnet del estudiante.</p>
        <div className="carnets">
          {carnets.map((c) => {
            const e = todos.find((x) => x.id === c.estudianteId);
            return (
              <article key={c.estudianteId} className="carnet">
                <div className="carnet-cabeza"><Buho tamano={34} /> <b>Ruvi</b></div>
                <img src={c.qr} alt={`Código QR de ${e?.nombre ?? 'estudiante'}`} />
                <b className="carnet-nombre">{e?.nombre}</b>
                <span className="chico">{[e?.grado && `Grado ${e.grado}`, e?.rutas[0]?.ruta].filter(Boolean).join(' · ')}</span>
              </article>
            );
          })}
        </div>
      </>
    );
  }

  return (
    <>
      <div className="titulo">
        <h1>Carnets con QR</h1>
        <span className="acciones">
          <button className="boton chico secundario" onClick={() => setElegidos(new Set(elegidos.size === todos.length ? [] : todos.map((e) => e.id)))}>
            {elegidos.size === todos.length && todos.length > 0 ? 'Quitar todos' : 'Elegir todos'}
          </button>
          <button className="boton chico" disabled={elegidos.size === 0 || generando} onClick={generar}>
            {generando ? 'Generando…' : `Generar ${elegidos.size || ''} carnets`}
          </button>
        </span>
      </div>
      <p className="tenue">El QR no tiene datos personales: es un código que solo la app Kairu puede validar. Si un estudiante pierde el carnet, genérale uno nuevo y el viejo deja de servir.</p>
      {error && <p className="error">{error}</p>}
      <Estado error={lista.error} cargando={!lista.datos} />
      {lista.datos && (
        <Tabla
          columnas={['', 'Estudiante', 'Grado', 'Ruta']}
          vacio="Primero registra estudiantes."
          filas={todos.map((e) => [
            <input type="checkbox" aria-label={`Elegir a ${e.nombre}`} checked={elegidos.has(e.id)} onChange={() => alternar(e.id)} />,
            <b>{e.nombre}</b>, e.grado ?? '—',
            e.rutas.map((r) => `${r.ruta} (${nombreJornada[r.jornada]})`).join(', ') || '—',
          ])}
        />
      )}
    </>
  );
}
