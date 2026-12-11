const hora = new Intl.DateTimeFormat('es-CO', { hour: 'numeric', minute: '2-digit' });

export const formatoHora = (iso: string | null | undefined) => (iso ? hora.format(new Date(iso)) : '—');

/** Medianoche de hoy en la hora del navegador, en ISO, para filtrar "lo de hoy". */
export function inicioDeHoy(): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

/** Fecha de hoy (AAAA-MM-DD) en la hora local. */
export function fechaDeHoy(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export const nombreJornada = { morning: 'Mañana', afternoon: 'Tarde' } as const;

export const nombreNovedad: Record<string, string> = {
  traffic: 'Trancón', mechanical: 'Falla mecánica', accident: 'Accidente', other: 'Otra',
};

export function haceCuanto(iso: string): string {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'hace un momento';
  const m = Math.round(s / 60);
  if (m < 60) return `hace ${m} min`;
  return `a las ${formatoHora(iso)}`;
}
