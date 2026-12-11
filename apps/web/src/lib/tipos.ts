export type Rol = 'admin' | 'coordinator' | 'monitor' | 'parent';
export type Jornada = 'morning' | 'afternoon';
export type Evento = 'boarded' | 'alighted' | 'no_show' | 'arrived_school';

export type Perfil = { id: string; role: Rol; full_name: string; school_id: string | null };

export type Punto = { lat: number; lng: number };

export type RutaEnVivo = {
  id: string;
  nombre: string;
  placa: string | null;
  conductor: string | null;
  monitora: string | null;
  inscritos: number;
  viaje: null | {
    id: string;
    jornada: Jornada;
    iniciado: string;
    llegadaColegio: string | null;
    aBordo: number;
    posicion: (Punto & { hora: string }) | null;
  };
};

export type FilaEstudiante = {
  id: string; nombre: string; grado: string | null;
  rutas: { ruta: string; parada: string; jornada: Jornada }[];
};

export type FilaAsistencia = {
  estudianteId: string; estudiante: string; ruta: string;
  subio: string | null; bajo: string | null; colegio: string | null; noAbordo: boolean;
};

export type Novedad = { id: string; tipo: string; mensaje: string; ruta: string; autor: string; hora: string };

export type Parada = Punto & { id: string; nombre: string; orden: number };

export type VistaHijo = {
  estudiante: { id: string; nombre: string; grado: string | null };
  ruta: null | {
    id: string; nombre: string; placa: string | null; conductor: string | null;
    jornada: Jornada; paradaId: string; paradas: Parada[];
  };
  viaje: null | {
    id: string; posicion: (Punto & { hora: string }) | null;
    llegadaParada: string | null; llegadaColegio: string | null;
  };
  eventos: { evento: Evento; hora: string }[];
  ausenteHoy: boolean;
};
