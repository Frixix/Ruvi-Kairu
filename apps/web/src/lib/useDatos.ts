import { useCallback, useEffect, useRef, useState } from 'react';

/** Carga datos, guarda el error y permite recargar sin parpadear la pantalla. */
export function useDatos<T>(cargar: () => Promise<T>, deps: unknown[] = []) {
  const [datos, setDatos] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef(cargar);
  ref.current = cargar;

  const recargar = useCallback(async () => {
    try {
      setDatos(await ref.current());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron cargar los datos.');
    }
  }, []);

  useEffect(() => {
    setDatos(null);
    recargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { datos, error, recargar };
}
