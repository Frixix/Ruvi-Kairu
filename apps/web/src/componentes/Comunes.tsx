import type { ReactNode } from 'react';
import { modoDemostracion } from '../lib/supabase';

export function AvisoDemo() {
  if (!modoDemostracion) return null;
  return <div className="aviso-demo">Modo demostración: datos de ejemplo. Conecta Supabase para ver los reales.</div>;
}

export function Estado({ error, cargando }: { error: string | null; cargando: boolean }) {
  if (error) return <p className="error">No se pudieron cargar los datos: {error}</p>;
  if (cargando) return <p className="tenue">Cargando…</p>;
  return null;
}

export function Tabla({ columnas, filas, vacio }: { columnas: string[]; filas: ReactNode[][]; vacio: string }) {
  if (filas.length === 0) return <p className="tenue">{vacio}</p>;
  return (
    <div className="tabla-envoltura">
      <table>
        <thead><tr>{columnas.map((c) => <th key={c}>{c}</th>)}</tr></thead>
        <tbody>{filas.map((f, i) => <tr key={i}>{f.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export function Etiqueta({ tono, children }: { tono: 'verde' | 'gris' | 'ambar' | 'rojo' | 'morado'; children: ReactNode }) {
  return <span className={`etiqueta ${tono}`}>{children}</span>;
}
