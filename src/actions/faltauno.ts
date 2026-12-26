'use server';

import { revalidatePath } from 'next/cache';
import {
  hydrateMatches,
  loadDatabase,
  sanitizeUser,
  saveAvailabilityPost,
  saveCourt,
  saveMatch,
  saveMatchResultAndScoreProde,
  saveParticipantsAndSyncMatch,
  saveProdePrediction,
  saveRatingAndRecalculate,
  saveVenue,
} from '@/lib/dataStore';
import { getSession } from '@/lib/session';
import { getArgentinaTimestamp } from '@/lib/timestamp';
import type {
  AppBootstrapData,
  AvailabilityPost,
  Court,
  DisponibilidadFranja,
  EstadoPago,
  MatchBooking,
  MatchEstado,
  MatchParticipant,
  MatchResult,
  Modalidad,
  Nivel,
  PlayerRating,
  Posicion,
  ProdePrediction,
  Venue,
} from '@/types/faltauno';

function addOneHour(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const nextH = (Number(hStr || 0) + 1) % 24;
  return `${String(nextH).padStart(2, '0')}:${mStr || '00'}`;
}

function defaultCupo(modalidad: Modalidad): number {
  if (modalidad === 'F5') return 10;
  if (modalidad === 'F7') return 14;
  return 22;
}

export async function getBootstrapData(): Promise<AppBootstrapData> {
  const [{ storageMode, db }, session] = await Promise.all([
    loadDatabase(),
    getSession(),
  ]);

  const users = db.users.map(sanitizeUser);
  const currentUser = session
    ? users.find((u) => u.id === session.user.id) || null
    : null;

  const matches = hydrateMatches(db.matches, db.participants);

  return {
    storageMode,
    currentUser,
    users,
    venues: db.venues,
    courts: db.courts,
    matches,
    ratings: db.ratings,
    availability: db.availability,
    prode: db.prode || [],
    resultados: db.resultados || [],
  };
}

export async function createMatchBookingAction(input: {
  courtId: string;
  fecha: string;
  horaInicio: string;
  nivel: Nivel;
  cupoTotal?: number;
  jugadoresIniciales: number;
  grupoDetalle?: string;
  posicionesBuscadas: Posicion[];
  esBonificado: boolean;
  esPublico: boolean;
  precioTotalOverride?: number;
  notas: string;
}) {
  const session = await getSession();
  if (!session) {
    return { error: 'Iniciá sesión para generar un turno o publicar un partido.' };
  }

  const { db } = await loadDatabase();
  const user = db.users.find((u) => u.id === session.user.id);
  const court = db.courts.find((c) => c.id === input.courtId);
  if (!court) return { error: 'Seleccioná una cancha válida.' };
  const venue = db.venues.find((v) => v.id === court.venueId);
  if (!venue) return { error: 'Estadio/complejo no encontrado.' };

  // Prevención de doble reserva en la misma cancha, fecha y hora
  const collision = db.matches.find(
    (m) =>
      m.courtId === court.id &&
      m.fecha === input.fecha &&
      m.horaInicio === input.horaInicio &&
      m.estado !== 'cancelado'
  );
  if (collision) {
    return {
      error: `Ese turno (${input.fecha} a las ${input.horaInicio}hs) ya está ocupado en ${court.nombre}. Elegí otro horario o sumate al partido abierto.`,
    };
  }

  const cupoTotal = input.cupoTotal || defaultCupo(court.modalidad);
  const iniciales = Math.max(1, Math.min(cupoTotal, input.jugadoresIniciales || 1));
  const precioTotal =
    input.precioTotalOverride && input.precioTotalOverride > 0
      ? input.precioTotalOverride
      : court.precioHora;
  const precioPorJugador = input.esBonificado
    ? 0
    : Math.round(precioTotal / cupoTotal);

  const matchId = `mat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const estadoInicial: MatchEstado =
    iniciales >= cupoTotal ? 'completo' : 'abierto';

  const newMatch: Omit<MatchBooking, 'participants'> = {
    id: matchId,
    courtId: court.id,
    venueId: venue.id,
    venueNombre: venue.nombre,
    courtNombre: court.nombre,
    barrio: venue.barrio,
    direccion: venue.direccion,
    fecha: input.fecha,
    horaInicio: input.horaInicio,
    horaFin: addOneHour(input.horaInicio),
    modalidad: court.modalidad,
    nivel: input.nivel,
    estado: estadoInicial,
    cupoTotal,
    cupoOcupado: iniciales,
    precioTotal,
    precioPorJugador,
    esBonificado: input.esBonificado,
    esPublico: input.esPublico,
    posicionesBuscadas:
      input.posicionesBuscadas.length > 0
        ? input.posicionesBuscadas
        : ['Cualquiera'],
    organizadorId: session.user.id,
    organizadorNombre: session.user.nombre,
    organizadorWhatsapp: user?.whatsapp || venue.whatsapp,
    aliasPago: venue.aliasPago,
    notas: input.notas.trim(),
    createdAt: getArgentinaTimestamp(),
  };

  await saveMatch(newMatch, true);

  const organizerParticipant: MatchParticipant = {
    id: `par-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    matchId,
    userId: session.user.id,
    nombre: session.user.nombre,
    apodo: session.user.apodo,
    posicion: session.user.posicion,
    invitadosCount: Math.max(0, iniciales - 1),
    invitadosDetalle:
      input.grupoDetalle?.trim() ||
      (iniciales > 1 ? `Grupo inicial (${iniciales} jugadores)` : ''),
    estadoPago: input.esBonificado ? 'bonificado' : 'senado',
    joinedAt: getArgentinaTimestamp(),
  };

  await saveParticipantsAndSyncMatch(matchId, (curr) => ({
    nextParticipants: [...curr, organizerParticipant],
  }));

  revalidatePath('/');
  return { success: true, matchId };
}

export async function joinMatchAction(input: {
  matchId: string;
  posicion: Posicion;
  invitadosCount: number;
  invitadosDetalle: string;
}) {
  const session = await getSession();
  if (!session) {
    return { error: 'Iniciá sesión para sumarte al partido y reservar tu lugar.' };
  }

  const invitados = Math.max(0, Math.min(5, input.invitadosCount || 0));

  const res = await saveParticipantsAndSyncMatch(input.matchId, (current) => {
    const existing = current.find((p) => p.userId === session.user.id);
    if (existing) {
      return {
        nextParticipants: current,
        error: 'Ya estás anotado en este partido.',
      };
    }

    const newEntry: MatchParticipant = {
      id: `par-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      matchId: input.matchId,
      userId: session.user.id,
      nombre: session.user.nombre,
      apodo: session.user.apodo,
      posicion: input.posicion || session.user.posicion,
      invitadosCount: invitados,
      invitadosDetalle: input.invitadosDetalle.trim(),
      estadoPago: 'pendiente',
      joinedAt: getArgentinaTimestamp(),
    };

    return { nextParticipants: [...current, newEntry] };
  });

  if (res.error) return { error: res.error };

  revalidatePath('/');
  return { success: true };
}

export async function leaveMatchAction(matchId: string) {
  const session = await getSession();
  if (!session) return { error: 'Iniciá sesión primero.' };

  const res = await saveParticipantsAndSyncMatch(matchId, (current) => ({
    nextParticipants: current.filter((p) => p.userId !== session.user.id),
  }));

  if (res.error) return { error: res.error };
  revalidatePath('/');
  return { success: true };
}

export async function updateParticipantPaymentAction(input: {
  matchId: string;
  participantId: string;
  estadoPago: EstadoPago;
}) {
  const session = await getSession();
  if (!session) return { error: 'Iniciá sesión primero.' };

  const res = await saveParticipantsAndSyncMatch(input.matchId, (current) => ({
    nextParticipants: current.map((p) =>
      p.id === input.participantId ? { ...p, estadoPago: input.estadoPago } : p
    ),
  }));

  if (res.error) return { error: res.error };
  revalidatePath('/');
  return { success: true };
}

export async function updateMatchStatusAction(input: {
  matchId: string;
  estado: MatchEstado;
}) {
  const session = await getSession();
  if (!session) return { error: 'Iniciá sesión primero.' };

  const { db } = await loadDatabase();
  const match = db.matches.find((m) => m.id === input.matchId);
  if (!match) return { error: 'Partido no encontrado.' };

  const isVenueOwner = db.venues.some(
    (v) => v.id === match.venueId && v.ownerId === session.user.id
  );
  if (
    match.organizadorId !== session.user.id &&
    !isVenueOwner &&
    session.user.rol !== 'admin'
  ) {
    return {
      error: 'Solo el organizador o el complejo dueño de la cancha pueden cambiar este estado.',
    };
  }

  await saveMatch({ ...match, estado: input.estado }, false);
  revalidatePath('/');
  return { success: true };
}

export async function createVenueAction(input: {
  nombre: string;
  barrio: string;
  direccion: string;
  whatsapp: string;
  aliasPago: string;
  descripcion: string;
  servicios: string[];
  horarioApertura: string;
  horarioCierre: string;
}) {
  const session = await getSession();
  if (!session) return { error: 'Iniciá sesión para registrar un estadio.' };

  if (!input.nombre.trim() || !input.direccion.trim()) {
    return { error: 'Completá el nombre y la dirección del complejo.' };
  }

  const venue: Venue = {
    id: `ven-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    ownerId: session.user.id,
    nombre: input.nombre.trim(),
    barrio: input.barrio || 'San Antonio de Padua',
    direccion: input.direccion.trim(),
    whatsapp: input.whatsapp.replace(/[^\d]/g, '') || '5491100000000',
    aliasPago: input.aliasPago.trim().toUpperCase(),
    descripcion: input.descripcion.trim(),
    servicios: input.servicios,
    horarioApertura: input.horarioApertura || '16:00',
    horarioCierre: input.horarioCierre || '00:00',
    rating: 4.8,
    verificado: true,
  };

  await saveVenue(venue);
  revalidatePath('/');
  return { success: true, venueId: venue.id };
}

export async function createCourtAction(input: {
  venueId: string;
  nombre: string;
  modalidad: Modalidad;
  superficie: string;
  techada: boolean;
  iluminacion: boolean;
  precioHora: number;
}) {
  const session = await getSession();
  if (!session) return { error: 'Iniciá sesión para agregar una cancha.' };

  if (!input.venueId || !input.nombre.trim()) {
    return { error: 'Elegí un estadio e ingresá el nombre de la cancha.' };
  }

  const court: Court = {
    id: `crt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    venueId: input.venueId,
    nombre: input.nombre.trim(),
    modalidad: input.modalidad,
    superficie: input.superficie.trim() || 'Sintético profesional',
    techada: input.techada,
    iluminacion: input.iluminacion,
    precioHora: Math.max(5000, Number(input.precioHora) || 45000),
    activa: true,
  };

  await saveCourt(court);
  revalidatePath('/');
  return { success: true };
}

export async function submitPlayerRatingAction(input: {
  matchId: string;
  matchResumen: string;
  evaluadoId: string;
  evaluadoNombre: string;
  nivelReal: number;
  puntualidad: number;
  conducta: number;
  comentario: string;
}) {
  const session = await getSession();
  if (!session) return { error: 'Iniciá sesión para calificar jugadores.' };

  if (session.user.id === input.evaluadoId) {
    return { error: 'No podés calificarte a vos mismo.' };
  }

  const { db } = await loadDatabase();
  const alreadyRated = db.ratings.some(
    (r) =>
      r.matchId === input.matchId &&
      r.evaluadorId === session.user.id &&
      r.evaluadoId === input.evaluadoId
  );
  if (alreadyRated) {
    return { error: 'Ya calificaste a este jugador en este partido.' };
  }

  const rating: PlayerRating = {
    id: `rat-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    matchId: input.matchId,
    matchResumen: input.matchResumen,
    evaluadorId: session.user.id,
    evaluadorNombre: session.user.nombre,
    evaluadoId: input.evaluadoId,
    evaluadoNombre: input.evaluadoNombre,
    nivelReal: Math.min(5, Math.max(1, input.nivelReal)),
    puntualidad: Math.min(5, Math.max(1, input.puntualidad)),
    conducta: Math.min(5, Math.max(1, input.conducta)),
    comentario: input.comentario.trim(),
    createdAt: getArgentinaTimestamp(),
  };

  await saveRatingAndRecalculate(rating);
  revalidatePath('/');
  return { success: true };
}

export async function publishAvailabilityAction(input: {
  barrio: string;
  posicion: Exclude<Posicion, 'Cualquiera'>;
  nivelDeclarado: Nivel;
  franja: DisponibilidadFranja;
  mensaje: string;
  whatsapp: string;
}) {
  const session = await getSession();
  if (!session) {
    return { error: 'Iniciá sesión para publicar tu disponibilidad.' };
  }

  const post: AvailabilityPost = {
    id: `av-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    userId: session.user.id,
    nombre: session.user.nombre,
    apodo: session.user.apodo,
    barrio: input.barrio,
    posicion: input.posicion,
    nivelDeclarado: input.nivelDeclarado,
    franja: input.franja,
    mensaje: input.mensaje.trim(),
    whatsapp: input.whatsapp.replace(/[^\d]/g, '') || '5491100000000',
    activo: true,
    createdAt: getArgentinaTimestamp(),
  };

  await saveAvailabilityPost(post);
  revalidatePath('/');
  return { success: true };
}

export async function submitProdePredictionAction(input: {
  matchId: string;
  golesClaro: number;
  golesOscuro: number;
  mvpNombre: string;
}) {
  const session = await getSession();
  if (!session) {
    return { error: 'Iniciá sesión para jugar al Prode y sumar puntos.' };
  }

  const { db } = await loadDatabase();
  const match = db.matches.find((m) => m.id === input.matchId);
  if (!match) return { error: 'Partido no encontrado.' };

  const alreadyResult = (db.resultados || []).some(
    (r) => r.matchId === input.matchId
  );
  if (alreadyResult) {
    return { error: 'Este partido ya tiene resultado oficial cargado.' };
  }

  const prediction: ProdePrediction = {
    id: `prd-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    matchId: input.matchId,
    userId: session.user.id,
    userNombre: session.user.nombre,
    userApodo: session.user.apodo,
    golesClaro: Math.max(0, Math.min(30, Math.round(input.golesClaro))),
    golesOscuro: Math.max(0, Math.min(30, Math.round(input.golesOscuro))),
    mvpNombre: input.mvpNombre.trim(),
    puntosGanados: 0,
    evaluado: false,
    createdAt: getArgentinaTimestamp(),
  };

  await saveProdePrediction(prediction);
  revalidatePath('/');
  return { success: true };
}

export async function saveMatchResultAction(input: {
  matchId: string;
  golesClaro: number;
  golesOscuro: number;
  mvpNombre: string;
  premioExtra: string;
  equipoClaroIds: string[];
  equipoOscuroIds: string[];
}) {
  const session = await getSession();
  if (!session) {
    return { error: 'Iniciá sesión para cargar el resultado del partido.' };
  }

  const { db } = await loadDatabase();
  const match = db.matches.find((m) => m.id === input.matchId);
  if (!match) return { error: 'Partido no encontrado.' };

  const golesClaro = Math.max(0, Math.min(30, Math.round(input.golesClaro)));
  const golesOscuro = Math.max(0, Math.min(30, Math.round(input.golesOscuro)));
  const ganador: MatchResult['ganador'] =
    golesClaro > golesOscuro
      ? 'claro'
      : golesOscuro > golesClaro
      ? 'oscuro'
      : 'empate';

  const result: MatchResult = {
    id: `res-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    matchId: input.matchId,
    golesClaro,
    golesOscuro,
    ganador,
    mvpNombre: input.mvpNombre.trim(),
    premioExtra: input.premioExtra.trim(),
    equipoClaroIds: input.equipoClaroIds,
    equipoOscuroIds: input.equipoOscuroIds,
    registradoPorId: session.user.id,
    createdAt: getArgentinaTimestamp(),
  };

  await saveMatchResultAndScoreProde(result);
  revalidatePath('/');
  return { success: true };
}
