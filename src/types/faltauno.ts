export type UserRole = 'jugador' | 'complejo' | 'admin';

export type Modalidad = 'F5' | 'F7' | 'F11';
export type Nivel = 'Recreativo' | 'Intermedio' | 'Competitivo';
export type Posicion =
  | 'Arquero'
  | 'Defensor'
  | 'Mediocampista'
  | 'Delantero'
  | 'Cualquiera';

export type DisponibilidadFranja = 'hoy' | 'noche' | 'finde';

export type MatchEstado =
  | 'abierto'
  | 'completo'
  | 'confirmado'
  | 'jugado'
  | 'cancelado';

export type EstadoPago = 'pendiente' | 'senado' | 'pagado' | 'bonificado';

export const ZONAS_OESTE = [
  'San Antonio de Padua',
  'Ituzaingó',
  'Castelar',
  'Merlo',
  'Morón',
  'Haedo',
  'Ramos Mejía',
  'Parque Leloir',
] as const;

export const HORARIOS_DISPONIBLES = [
  '16:00',
  '17:00',
  '18:00',
  '19:00',
  '20:00',
  '21:00',
  '22:00',
  '23:00',
] as const;

export interface UserProfile {
  id: string;
  email: string;
  passwordHash: string;
  nombre: string;
  apodo: string;
  whatsapp: string;
  rol: UserRole;
  barrio: string;
  posicion: Exclude<Posicion, 'Cualquiera'>;
  nivelDeclarado: Nivel;
  disponibleHoy: boolean;
  disponibilidad: DisponibilidadFranja[];
  ratingNivel: number;
  ratingPuntualidad: number;
  ratingConducta: number;
  partidosJugados: number;
  bio: string;
  estado: 'Activo' | 'Suspendido';
  createdAt: string;
}

export type PublicUserProfile = Omit<UserProfile, 'passwordHash'>;

export interface SessionUser {
  id: string;
  email: string;
  nombre: string;
  apodo: string;
  rol: UserRole;
  barrio: string;
  posicion: Exclude<Posicion, 'Cualquiera'>;
}

export interface Venue {
  id: string;
  ownerId: string;
  nombre: string;
  barrio: string;
  direccion: string;
  whatsapp: string;
  aliasPago: string;
  descripcion: string;
  servicios: string[];
  horarioApertura: string;
  horarioCierre: string;
  rating: number;
  verificado: boolean;
}

export interface Court {
  id: string;
  venueId: string;
  nombre: string;
  modalidad: Modalidad;
  superficie: string;
  techada: boolean;
  iluminacion: boolean;
  precioHora: number;
  activa: boolean;
}

export interface MatchParticipant {
  id: string;
  matchId: string;
  userId: string;
  nombre: string;
  apodo: string;
  posicion: Posicion;
  invitadosCount: number;
  invitadosDetalle: string;
  estadoPago: EstadoPago;
  joinedAt: string;
}

export interface MatchBooking {
  id: string;
  courtId: string;
  venueId: string;
  venueNombre: string;
  courtNombre: string;
  barrio: string;
  direccion: string;
  fecha: string; // YYYY-MM-DD
  horaInicio: string; // HH:mm
  horaFin: string; // HH:mm
  modalidad: Modalidad;
  nivel: Nivel;
  estado: MatchEstado;
  cupoTotal: number;
  cupoOcupado: number;
  precioTotal: number;
  precioPorJugador: number;
  esBonificado: boolean;
  esPublico: boolean;
  posicionesBuscadas: Posicion[];
  organizadorId: string;
  organizadorNombre: string;
  organizadorWhatsapp: string;
  aliasPago: string;
  notas: string;
  createdAt: string;
  participants: MatchParticipant[];
}

export interface PlayerRating {
  id: string;
  matchId: string;
  matchResumen: string;
  evaluadorId: string;
  evaluadorNombre: string;
  evaluadoId: string;
  evaluadoNombre: string;
  nivelReal: number;
  puntualidad: number;
  conducta: number;
  comentario: string;
  createdAt: string;
}

export interface AvailabilityPost {
  id: string;
  userId: string;
  nombre: string;
  apodo: string;
  barrio: string;
  posicion: Exclude<Posicion, 'Cualquiera'>;
  nivelDeclarado: Nivel;
  franja: DisponibilidadFranja;
  mensaje: string;
  whatsapp: string;
  activo: boolean;
  createdAt: string;
}

export interface ProdePrediction {
  id: string;
  matchId: string;
  userId: string;
  userNombre: string;
  userApodo: string;
  golesClaro: number;
  golesOscuro: number;
  mvpNombre: string;
  puntosGanados: number;
  evaluado: boolean;
  createdAt: string;
}

export interface MatchResult {
  id: string;
  matchId: string;
  golesClaro: number;
  golesOscuro: number;
  ganador: 'claro' | 'oscuro' | 'empate';
  mvpNombre: string;
  premioExtra: string;
  equipoClaroIds: string[];
  equipoOscuroIds: string[];
  registradoPorId: string;
  createdAt: string;
}

export interface PilotDatabase {
  users: UserProfile[];
  venues: Venue[];
  courts: Court[];
  matches: Omit<MatchBooking, 'participants'>[];
  participants: MatchParticipant[];
  ratings: PlayerRating[];
  availability: AvailabilityPost[];
  prode: ProdePrediction[];
  resultados: MatchResult[];
}

export interface AppBootstrapData {
  storageMode: 'google-sheets' | 'pilot-local';
  currentUser: PublicUserProfile | null;
  users: PublicUserProfile[];
  venues: Venue[];
  courts: Court[];
  matches: MatchBooking[];
  ratings: PlayerRating[];
  availability: AvailabilityPost[];
  prode: ProdePrediction[];
  resultados: MatchResult[];
}
