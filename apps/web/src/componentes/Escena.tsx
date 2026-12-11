import type { ReactNode } from 'react';
import { BuhoConLuna } from './Buho';

/** Árbol en sombra para un costado de la escena. El del lado derecho se dibuja en espejo. */
function Arbol({ lado }: { lado: 'izq' | 'der' }) {
  return (
    <svg className={`arbol ${lado}`} viewBox="0 0 230 844" preserveAspectRatio="xMinYMin slice" aria-hidden="true">
      <g className="arbol-ramas">
        <path d="M0 844L0 0L42 0C46 120 40 260 48 400C52 540 44 700 60 844Z" />
        <g fill="none" strokeLinecap="round">
          <path d="M44 130C90 118 130 86 172 94" strokeWidth="11" />
          <path d="M92 112C110 78 122 56 150 44" strokeWidth="6" />
          <path d="M46 300C100 290 140 322 192 302" strokeWidth="10" />
          <path d="M140 312C160 338 182 346 204 362" strokeWidth="5" />
          <path d="M50 520C92 500 122 470 162 480" strokeWidth="8" />
        </g>
        <circle cx="172" cy="92" r="28" /><circle cx="150" cy="42" r="20" /><circle cx="122" cy="66" r="18" />
        <circle cx="196" cy="300" r="25" /><circle cx="208" cy="362" r="16" /><circle cx="164" cy="478" r="22" />
        <circle cx="50" cy="8" r="56" /><circle cx="130" cy="-4" r="42" />
        <ellipse cx="60" cy="846" rx="120" ry="64" />
      </g>
    </svg>
  );
}

const luciernagas = [
  { x: 18, y: 14, d: 0 }, { x: 80, y: 24, d: 0.8 }, { x: 12, y: 58, d: 1.4 },
  { x: 86, y: 62, d: 0.4 }, { x: 52, y: 10, d: 1.9 }, { x: 30, y: 80, d: 1.1 },
];

const camino = 'M20 120C80 60 120 150 190 95S300 40 360 80';

/**
 * Escena de entrada: bosque de sombras, luciérnagas y el búho delante de la luna.
 * En la fase "viajando" el bosque se abre, aparece la ruta y el búho la sigue con los ojos.
 */
export function Escena({ kairu = false, viajando = false, children }: { kairu?: boolean; viajando?: boolean; children?: ReactNode }) {
  return (
    <div className={`escena${kairu ? ' kairu' : ''}${viajando ? ' viajando' : ''}`}>
      <svg className="lejanos" viewBox="0 0 390 120" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 120L0 50Q20 8 40 40Q62 -20 86 36Q110 0 134 46Q160 -10 186 40Q212 6 236 48Q262 -14 288 38Q314 4 338 44Q364 -10 390 36L390 120Z" />
      </svg>
      {luciernagas.map((l, i) => (
        <span key={i} className="luciernaga" style={{ left: `${l.x}%`, top: `${l.y}%`, animationDelay: `${l.d}s` }} />
      ))}
      <Arbol lado="izq" />
      <Arbol lado="der" />

      <div className="escena-centro">
        <BuhoConLuna tamano={220} kairu={kairu} siguiendo={viajando} />
        <div className="escena-nombre">{kairu ? 'Kairu' : 'Ruvi'}</div>
        {viajando && (
          <div className="escena-ruta" aria-live="polite">
            <svg viewBox="0 0 390 170" aria-hidden="true">
              <path d={camino} className="ruta-fondo" />
              <path d={camino} className="ruta-trazo" pathLength={100} />
              <circle cx="20" cy="120" r="7" fill="#fff" />
              <path d="M360 78C360 78 350 66 350 60A10 10 0 0 1 370 60C370 66 360 78 360 78Z" fill="#fff" />
              <circle r="12" className="ruta-bus">
                <animateMotion dur="2.8s" begin="0s" fill="freeze" path={camino}
                  calcMode="spline" keyTimes="0;1" keySplines="0.45 0 0.55 1" />
              </circle>
              <text x="8" y="150" className="ruta-texto">Casa</text>
              <text x="382" y="106" className="ruta-texto" textAnchor="end">Colegio</text>
            </svg>
            <p>Cargando tu ruta…</p>
          </div>
        )}
        {!viajando && children}
      </div>
    </div>
  );
}
