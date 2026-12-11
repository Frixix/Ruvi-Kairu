import { useEffect } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import type { Punto } from '../lib/tipos';

export type Bus = Punto & { id: string; etiqueta: string; detalle?: string };
export type Marca = Punto & { id: string; etiqueta: string; destacada?: boolean };

const iconoBus = (texto: string) => L.divIcon({
  className: '',
  html: `<div class="pin-bus"><span>🚌</span><b>${texto.replace(/[<>&"]/g, '')}</b></div>`,
  iconSize: [0, 0],
});
const iconoParada = (destacada: boolean) => L.divIcon({
  className: '',
  html: `<div class="pin-parada${destacada ? ' destacada' : ''}"></div>`,
  iconSize: [0, 0],
});

const iconoNueva = L.divIcon({ className: '', html: '<div class="pin-parada nueva"></div>', iconSize: [0, 0] });

/** Avisa dónde hizo clic la persona (para ubicar una parada nueva). */
function Clic({ alClic }: { alClic: (p: Punto) => void }) {
  useMapEvents({ click: (e) => alClic({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

/** Ajusta el encuadre la primera vez que hay puntos (no en cada movimiento del bus). */
function Encuadre({ puntos, clave }: { puntos: Punto[]; clave: string }) {
  const mapa = useMap();
  useEffect(() => {
    if (puntos.length === 0) return;
    if (puntos.length === 1) mapa.setView([puntos[0].lat, puntos[0].lng], 15, { animate: false });
    else mapa.fitBounds(L.latLngBounds(puntos.map((p): [number, number] => [p.lat, p.lng])), { padding: [40, 40], animate: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);
  return null;
}

export function Mapa({ buses = [], paradas = [], alto = 420, alClic, nueva }: {
  buses?: Bus[]; paradas?: Marca[]; alto?: number; alClic?: (p: Punto) => void; nueva?: Punto | null;
}) {
  const puntos = [...paradas, ...buses];
  const clave = paradas.map((p) => p.id).join() + '|' + buses.map((b) => b.id).join();
  return (
    <div className={alClic ? 'mapa editable' : 'mapa'} style={{ height: alto }}>
      <MapContainer center={[4.65, -74.06]} zoom={12} style={{ height: '100%' }} scrollWheelZoom={false}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Encuadre puntos={puntos} clave={clave} />
        {alClic && <Clic alClic={alClic} />}
        {nueva && <Marker position={[nueva.lat, nueva.lng]} icon={iconoNueva} />}
        {paradas.length > 1 && (
          <Polyline positions={paradas.map((p): [number, number] => [p.lat, p.lng])} pathOptions={{ color: '#7C3AED', weight: 4, opacity: 0.5 }} />
        )}
        {paradas.map((p) => (
          <Marker key={p.id} position={[p.lat, p.lng]} icon={iconoParada(!!p.destacada)}>
            <Tooltip>{p.etiqueta}</Tooltip>
          </Marker>
        ))}
        {buses.map((b) => (
          <Marker key={b.id} position={[b.lat, b.lng]} icon={iconoBus(b.etiqueta)} zIndexOffset={1000}>
            {b.detalle && <Tooltip>{b.detalle}</Tooltip>}
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
