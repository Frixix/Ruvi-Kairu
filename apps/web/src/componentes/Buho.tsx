import { paletaKairu, paletaRuvi } from '../lib/paleta';

/**
 * El búho de Ruvi (morado) o Kairu (verde). Parpadea y mira a los lados.
 * Con `siguiendo` mira de izquierda a derecha, como siguiendo la ruta.
 */
export function Buho({ kairu = false, tamano = 120, siguiendo = false }: { kairu?: boolean; tamano?: number; siguiendo?: boolean }) {
  const p = kairu ? paletaKairu : paletaRuvi;
  const ambar = '#F59E0B';
  return (
    <svg viewBox="0 0 200 200" width={tamano} height={tamano} role="img" aria-label={kairu ? 'Kairu' : 'Ruvi'}
      className={siguiendo ? 'buho siguiendo' : 'buho'}>
      <path d="M56 60C44 40 50 24 72 40Z M144 60C156 40 150 24 128 40Z" fill={p.cuerpo} />
      <ellipse cx="30" cy="130" rx="15" ry="30" transform="rotate(-12 30 130)" fill={p.ala} />
      <ellipse cx="170" cy="130" rx="15" ry="30" transform="rotate(12 170 130)" fill={p.ala} />
      <ellipse cx="100" cy="116" rx="80" ry="76" fill={p.cuerpo} />
      <path d="M100 184C70 168 60 152 71 141C80 132 94 134 100 145C106 134 120 132 129 141C140 152 130 168 100 184Z" fill={p.panza} />
      <path d="M88 156q5 5 10 0M102 156q5 5 10 0" stroke={p.marca} strokeWidth="3" strokeLinecap="round" fill="none" />
      {[72, 128].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="100" r="35" fill={p.disco} />
          <circle cx={cx} cy="100" r="27" fill="#fff" />
          <g className="buho-pupila">
            <circle cx={cx} cy="102" r="17" fill={ambar} />
            <circle cx={cx} cy="102" r="13" fill="#1A1033" />
            <circle cx={cx + 5} cy="96" r="5" fill="#fff" />
            <circle cx={cx - 5} cy="108" r="2.5" fill="#fff" />
          </g>
          <ellipse className="buho-parpado" cx={cx} cy="100" rx="28" ry="28" fill={p.ala} />
        </g>
      ))}
      <ellipse cx="50" cy="134" rx="11" ry="6" fill="rgba(244,114,182,.45)" />
      <ellipse cx="150" cy="134" rx="11" ry="6" fill="rgba(244,114,182,.45)" />
      <path d="M94 122Q100 116 106 122Q100 132 94 122Z" fill={ambar} />
      <ellipse cx="84" cy="191" rx="8" ry="5" fill={ambar} />
      <ellipse cx="116" cy="191" rx="8" ry="5" fill={ambar} />
    </svg>
  );
}

const crateres = [[92, 70, 20], [206, 58, 12], [236, 128, 18], [58, 150, 11], [150, 34, 7]];

/** El búho delante de la luna de Frixmoon. */
export function BuhoConLuna({ tamano = 220, kairu = false, siguiendo = false }: { tamano?: number; kairu?: boolean; siguiendo?: boolean }) {
  const p = kairu ? paletaKairu : paletaRuvi;
  return (
    <div className="luna" style={{ width: tamano, height: tamano, background: p.luna }}>
      <svg className="luna-crateres" viewBox="0 0 300 300" aria-hidden="true">
        {crateres.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={p.crater} />)}
      </svg>
      <Buho tamano={tamano * 0.74} kairu={kairu} siguiendo={siguiendo} />
    </div>
  );
}
