import { useEffect, useRef } from 'react';
import { modoDemostracion, supabase } from './supabase';

/**
 * Llama a `alCambiar` cuando llega un cambio en vivo de alguna de las tablas
 * (Supabase Realtime respeta las reglas de seguridad por fila).
 * En modo demostración repite cada `cadaMsDemo` para que el bus se mueva.
 */
export function useTiempoReal(tablas: string[], alCambiar: () => void, cadaMsDemo = 3000) {
  const ref = useRef(alCambiar);
  ref.current = alCambiar;
  const clave = tablas.join(',');

  useEffect(() => {
    if (modoDemostracion || !supabase) {
      const id = window.setInterval(() => ref.current(), cadaMsDemo);
      return () => window.clearInterval(id);
    }
    let espera: number | undefined;
    // Agrupa ráfagas de cambios (varias posiciones seguidas) en una sola recarga.
    const avisar = () => {
      window.clearTimeout(espera);
      espera = window.setTimeout(() => ref.current(), 1500);
    };
    const canal = supabase.channel(`vivo-${clave}-${Math.random().toString(36).slice(2)}`);
    for (const tabla of clave.split(',')) {
      canal.on('postgres_changes', { event: '*', schema: 'public', table: tabla }, avisar);
    }
    canal.subscribe();
    // Respaldo por si la conexión en vivo se cae: recarga cada minuto.
    const respaldo = window.setInterval(() => ref.current(), 60_000);
    return () => {
      window.clearTimeout(espera);
      window.clearInterval(respaldo);
      supabase!.removeChannel(canal);
    };
  }, [clave, cadaMsDemo]);
}
