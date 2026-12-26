import fs from 'fs';
import path from 'path';
import {
  getGoogleSheetsClient,
  getSpreadsheetId,
  isGoogleSheetsConfigured,
  SHEET_TABS,
} from '@/lib/googleSheets';
import { createInitialSeedData } from '@/lib/seedData';
import type {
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
  PilotDatabase,
  PlayerRating,
  Posicion,
  ProdePrediction,
  PublicUserProfile,
  UserProfile,
  UserRole,
  Venue,
} from '@/types/faltauno';

const LOCAL_DB_PATH = path.join(process.cwd(), '.faltauno-pilot-db.json');

export function sanitizeUser(user: UserProfile): PublicUserProfile {
  const { passwordHash: _passwordHash, ...rest } = user;
  void _passwordHash;
  return rest;
}

function parseList<T extends string>(raw: string | undefined): T[] {
  if (!raw) return [];
  return raw
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean) as T[];
}

function serializeList(list: string[]): string {
  return list.join('|');
}

function toBool(raw: string | undefined): boolean {
  return raw === 'true' || raw === 'TRUE' || raw === '1' || raw === 'Sí';
}

function toNum(raw: string | undefined, fallback = 0): number {
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

// ============================================================
// CAPA LOCAL (MODO PILOTO SIN CREDENCIALES DE GOOGLE SHEETS)
// ============================================================
function readLocalDb(): PilotDatabase {
  try {
    if (fs.existsSync(LOCAL_DB_PATH)) {
      const raw = fs.readFileSync(LOCAL_DB_PATH, 'utf-8');
      return JSON.parse(raw) as PilotDatabase;
    }
  } catch (err) {
    console.error('Error leyendo DB piloto local, reinicializando:', err);
  }
  const seed = createInitialSeedData();
  writeLocalDb(seed);
  return seed;
}

function writeLocalDb(db: PilotDatabase): void {
  try {
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
  } catch (err) {
    console.error('No se pudo persistir DB piloto local:', err);
  }
}

// ============================================================
// CAPA GOOGLE SHEETS (PRUEBA PILOTO REAL EN LA NUBE)
// ============================================================
async function readRange(tab: string, range: string): Promise<string[][]> {
  const sheets = await getGoogleSheetsClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: getSpreadsheetId(),
    range: `${tab}!${range}`,
  });
  return (res.data.values as string[][] | undefined) || [];
}

async function appendRow(tab: string, values: (string | number | boolean)[]) {
  const sheets = await getGoogleSheetsClient();
  await sheets.spreadsheets.values.append({
    spreadsheetId: getSpreadsheetId(),
    range: `${tab}!A:Z`,
    valueInputOption: 'USER_ENTERED',
    requestBody: {
      values: [values.map((v) => String(v))],
    },
  });
}

async function rewriteTab(
  tab: string,
  headers: string[],
  rows: (string | number | boolean)[][]
) {
  const sheets = await getGoogleSheetsClient();
  const spreadsheetId = getSpreadsheetId();
  await sheets.spreadsheets.values.clear({
    spreadsheetId,
    range: `${tab}!A:Z`,
  });
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `${tab}!A1`,
    valueInputOption: 'USER_ENTERED',
    requestBody: {
      values: [headers, ...rows.map((r) => r.map((v) => String(v)))],
    },
  });
}

export const SHEET_HEADERS = {
  [SHEET_TABS.USERS]: [
    'id',
    'email',
    'passwordHash',
    'nombre',
    'apodo',
    'whatsapp',
    'rol',
    'barrio',
    'posicion',
    'nivelDeclarado',
    'disponibleHoy',
    'disponibilidad',
    'ratingNivel',
    'ratingPuntualidad',
    'ratingConducta',
    'partidosJugados',
    'bio',
    'estado',
    'createdAt',
  ],
  [SHEET_TABS.VENUES]: [
    'id',
    'ownerId',
    'nombre',
    'barrio',
    'direccion',
    'whatsapp',
    'aliasPago',
    'descripcion',
    'servicios',
    'horarioApertura',
    'horarioCierre',
    'rating',
    'verificado',
  ],
  [SHEET_TABS.COURTS]: [
    'id',
    'venueId',
    'nombre',
    'modalidad',
    'superficie',
    'techada',
    'iluminacion',
    'precioHora',
    'activa',
  ],
  [SHEET_TABS.MATCHES]: [
    'id',
    'courtId',
    'venueId',
    'venueNombre',
    'courtNombre',
    'barrio',
    'direccion',
    'fecha',
    'horaInicio',
    'horaFin',
    'modalidad',
    'nivel',
    'estado',
    'cupoTotal',
    'cupoOcupado',
    'precioTotal',
    'precioPorJugador',
    'esBonificado',
    'esPublico',
    'posicionesBuscadas',
    'organizadorId',
    'organizadorNombre',
    'organizadorWhatsapp',
    'aliasPago',
    'notas',
    'createdAt',
  ],
  [SHEET_TABS.PARTICIPANTS]: [
    'id',
    'matchId',
    'userId',
    'nombre',
    'apodo',
    'posicion',
    'invitadosCount',
    'invitadosDetalle',
    'estadoPago',
    'joinedAt',
  ],
  [SHEET_TABS.RATINGS]: [
    'id',
    'matchId',
    'matchResumen',
    'evaluadorId',
    'evaluadorNombre',
    'evaluadoId',
    'evaluadoNombre',
    'nivelReal',
    'puntualidad',
    'conducta',
    'comentario',
    'createdAt',
  ],
  [SHEET_TABS.AVAILABILITY]: [
    'id',
    'userId',
    'nombre',
    'apodo',
    'barrio',
    'posicion',
    'nivelDeclarado',
    'franja',
    'mensaje',
    'whatsapp',
    'activo',
    'createdAt',
  ],
  [SHEET_TABS.PRODE]: [
    'id',
    'matchId',
    'userId',
    'userNombre',
    'userApodo',
    'golesClaro',
    'golesOscuro',
    'mvpNombre',
    'puntosGanados',
    'evaluado',
    'createdAt',
  ],
  [SHEET_TABS.RESULTADOS]: [
    'id',
    'matchId',
    'golesClaro',
    'golesOscuro',
    'ganador',
    'mvpNombre',
    'premioExtra',
    'equipoClaroIds',
    'equipoOscuroIds',
    'registradoPorId',
    'createdAt',
  ],
};

function userToRow(u: UserProfile) {
  return [
    u.id,
    u.email,
    u.passwordHash,
    u.nombre,
    u.apodo,
    u.whatsapp,
    u.rol,
    u.barrio,
    u.posicion,
    u.nivelDeclarado,
    u.disponibleHoy,
    serializeList(u.disponibilidad),
    u.ratingNivel,
    u.ratingPuntualidad,
    u.ratingConducta,
    u.partidosJugados,
    u.bio,
    u.estado,
    u.createdAt,
  ];
}

function rowToUser(r: string[]): UserProfile {
  return {
    id: r[0] || '',
    email: r[1] || '',
    passwordHash: r[2] || '',
    nombre: r[3] || '',
    apodo: r[4] || r[3] || '',
    whatsapp: r[5] || '',
    rol: (r[6] as UserRole) || 'jugador',
    barrio: r[7] || 'San Antonio de Padua',
    posicion: (r[8] as UserProfile['posicion']) || 'Mediocampista',
    nivelDeclarado: (r[9] as Nivel) || 'Intermedio',
    disponibleHoy: toBool(r[10]),
    disponibilidad: parseList<DisponibilidadFranja>(r[11]),
    ratingNivel: toNum(r[12], 4.5),
    ratingPuntualidad: toNum(r[13], 4.8),
    ratingConducta: toNum(r[14], 4.8),
    partidosJugados: toNum(r[15], 0),
    bio: r[16] || '',
    estado: (r[17] as 'Activo' | 'Suspendido') || 'Activo',
    createdAt: r[18] || '',
  };
}

function venueToRow(v: Venue) {
  return [
    v.id,
    v.ownerId,
    v.nombre,
    v.barrio,
    v.direccion,
    v.whatsapp,
    v.aliasPago,
    v.descripcion,
    serializeList(v.servicios),
    v.horarioApertura,
    v.horarioCierre,
    v.rating,
    v.verificado,
  ];
}

function rowToVenue(r: string[]): Venue {
  return {
    id: r[0] || '',
    ownerId: r[1] || '',
    nombre: r[2] || '',
    barrio: r[3] || '',
    direccion: r[4] || '',
    whatsapp: r[5] || '',
    aliasPago: r[6] || '',
    descripcion: r[7] || '',
    servicios: parseList<string>(r[8]),
    horarioApertura: r[9] || '16:00',
    horarioCierre: r[10] || '00:00',
    rating: toNum(r[11], 4.7),
    verificado: toBool(r[12]),
  };
}

function courtToRow(c: Court) {
  return [
    c.id,
    c.venueId,
    c.nombre,
    c.modalidad,
    c.superficie,
    c.techada,
    c.iluminacion,
    c.precioHora,
    c.activa,
  ];
}

function rowToCourt(r: string[]): Court {
  return {
    id: r[0] || '',
    venueId: r[1] || '',
    nombre: r[2] || '',
    modalidad: (r[3] as Modalidad) || 'F5',
    superficie: r[4] || 'Sintético',
    techada: toBool(r[5]),
    iluminacion: toBool(r[6]),
    precioHora: toNum(r[7], 45000),
    activa: r[8] === undefined ? true : toBool(r[8]),
  };
}

function matchToRow(m: Omit<MatchBooking, 'participants'>) {
  return [
    m.id,
    m.courtId,
    m.venueId,
    m.venueNombre,
    m.courtNombre,
    m.barrio,
    m.direccion,
    m.fecha,
    m.horaInicio,
    m.horaFin,
    m.modalidad,
    m.nivel,
    m.estado,
    m.cupoTotal,
    m.cupoOcupado,
    m.precioTotal,
    m.precioPorJugador,
    m.esBonificado,
    m.esPublico,
    serializeList(m.posicionesBuscadas),
    m.organizadorId,
    m.organizadorNombre,
    m.organizadorWhatsapp,
    m.aliasPago,
    m.notas,
    m.createdAt,
  ];
}

function rowToMatch(r: string[]): Omit<MatchBooking, 'participants'> {
  return {
    id: r[0] || '',
    courtId: r[1] || '',
    venueId: r[2] || '',
    venueNombre: r[3] || '',
    courtNombre: r[4] || '',
    barrio: r[5] || '',
    direccion: r[6] || '',
    fecha: r[7] || '',
    horaInicio: r[8] || '',
    horaFin: r[9] || '',
    modalidad: (r[10] as Modalidad) || 'F5',
    nivel: (r[11] as Nivel) || 'Intermedio',
    estado: (r[12] as MatchEstado) || 'abierto',
    cupoTotal: toNum(r[13], 10),
    cupoOcupado: toNum(r[14], 0),
    precioTotal: toNum(r[15], 45000),
    precioPorJugador: toNum(r[16], 4500),
    esBonificado: toBool(r[17]),
    esPublico: r[18] === undefined ? true : toBool(r[18]),
    posicionesBuscadas: parseList<Posicion>(r[19]),
    organizadorId: r[20] || '',
    organizadorNombre: r[21] || '',
    organizadorWhatsapp: r[22] || '',
    aliasPago: r[23] || '',
    notas: r[24] || '',
    createdAt: r[25] || '',
  };
}

function participantToRow(p: MatchParticipant) {
  return [
    p.id,
    p.matchId,
    p.userId,
    p.nombre,
    p.apodo,
    p.posicion,
    p.invitadosCount,
    p.invitadosDetalle,
    p.estadoPago,
    p.joinedAt,
  ];
}

function rowToParticipant(r: string[]): MatchParticipant {
  return {
    id: r[0] || '',
    matchId: r[1] || '',
    userId: r[2] || '',
    nombre: r[3] || '',
    apodo: r[4] || '',
    posicion: (r[5] as Posicion) || 'Cualquiera',
    invitadosCount: toNum(r[6], 0),
    invitadosDetalle: r[7] || '',
    estadoPago: (r[8] as EstadoPago) || 'pendiente',
    joinedAt: r[9] || '',
  };
}

function ratingToRow(rt: PlayerRating) {
  return [
    rt.id,
    rt.matchId,
    rt.matchResumen,
    rt.evaluadorId,
    rt.evaluadorNombre,
    rt.evaluadoId,
    rt.evaluadoNombre,
    rt.nivelReal,
    rt.puntualidad,
    rt.conducta,
    rt.comentario,
    rt.createdAt,
  ];
}

function rowToRating(r: string[]): PlayerRating {
  return {
    id: r[0] || '',
    matchId: r[1] || '',
    matchResumen: r[2] || '',
    evaluadorId: r[3] || '',
    evaluadorNombre: r[4] || '',
    evaluadoId: r[5] || '',
    evaluadoNombre: r[6] || '',
    nivelReal: toNum(r[7], 5),
    puntualidad: toNum(r[8], 5),
    conducta: toNum(r[9], 5),
    comentario: r[10] || '',
    createdAt: r[11] || '',
  };
}

function availabilityToRow(a: AvailabilityPost) {
  return [
    a.id,
    a.userId,
    a.nombre,
    a.apodo,
    a.barrio,
    a.posicion,
    a.nivelDeclarado,
    a.franja,
    a.mensaje,
    a.whatsapp,
    a.activo,
    a.createdAt,
  ];
}

function rowToAvailability(r: string[]): AvailabilityPost {
  return {
    id: r[0] || '',
    userId: r[1] || '',
    nombre: r[2] || '',
    apodo: r[3] || '',
    barrio: r[4] || '',
    posicion: (r[5] as AvailabilityPost['posicion']) || 'Mediocampista',
    nivelDeclarado: (r[6] as Nivel) || 'Intermedio',
    franja: (r[7] as DisponibilidadFranja) || 'hoy',
    mensaje: r[8] || '',
    whatsapp: r[9] || '',
    activo: r[10] === undefined ? true : toBool(r[10]),
    createdAt: r[11] || '',
  };
}

function prodeToRow(p: ProdePrediction) {
  return [
    p.id,
    p.matchId,
    p.userId,
    p.userNombre,
    p.userApodo,
    p.golesClaro,
    p.golesOscuro,
    p.mvpNombre,
    p.puntosGanados,
    p.evaluado,
    p.createdAt,
  ];
}

function rowToProde(r: string[]): ProdePrediction {
  return {
    id: r[0] || '',
    matchId: r[1] || '',
    userId: r[2] || '',
    userNombre: r[3] || '',
    userApodo: r[4] || '',
    golesClaro: toNum(r[5], 0),
    golesOscuro: toNum(r[6], 0),
    mvpNombre: r[7] || '',
    puntosGanados: toNum(r[8], 0),
    evaluado: toBool(r[9]),
    createdAt: r[10] || '',
  };
}

function resultToRow(res: MatchResult) {
  return [
    res.id,
    res.matchId,
    res.golesClaro,
    res.golesOscuro,
    res.ganador,
    res.mvpNombre,
    res.premioExtra,
    serializeList(res.equipoClaroIds),
    serializeList(res.equipoOscuroIds),
    res.registradoPorId,
    res.createdAt,
  ];
}

function rowToResult(r: string[]): MatchResult {
  return {
    id: r[0] || '',
    matchId: r[1] || '',
    golesClaro: toNum(r[2], 0),
    golesOscuro: toNum(r[3], 0),
    ganador: (r[4] as MatchResult['ganador']) || 'empate',
    mvpNombre: r[5] || '',
    premioExtra: r[6] || '',
    equipoClaroIds: parseList<string>(r[7]),
    equipoOscuroIds: parseList<string>(r[8]),
    registradoPorId: r[9] || '',
    createdAt: r[10] || '',
  };
}

async function readRangeSafe(tab: string, range: string): Promise<string[][]> {
  try {
    return await readRange(tab, range);
  } catch {
    return [];
  }
}

async function ensureSheetTab(tab: string, headers: string[]) {
  const sheets = await getGoogleSheetsClient();
  const spreadsheetId = getSpreadsheetId();
  const meta = await sheets.spreadsheets.get({ spreadsheetId });
  const exists = (meta.data.sheets || []).some(
    (s) => s.properties?.title === tab
  );
  if (!exists) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [{ addSheet: { properties: { title: tab } } }],
      },
    });
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${tab}!A1`,
      valueInputOption: 'USER_ENTERED',
      requestBody: { values: [headers] },
    });
  }
}

// ============================================================
// REPOSITORIO UNIFICADO (FÁCIL DE MIGRAR LUEGO A SUPABASE)
// ============================================================
export async function loadDatabase(): Promise<{
  storageMode: 'google-sheets' | 'pilot-local';
  db: PilotDatabase;
}> {
  if (!isGoogleSheetsConfigured()) {
    const db = readLocalDb();
    return {
      storageMode: 'pilot-local',
      db: {
        ...db,
        prode: db.prode || [],
        resultados: db.resultados || [],
      },
    };
  }

  try {
    const [
      userRows,
      venueRows,
      courtRows,
      matchRows,
      participantRows,
      ratingRows,
      availRows,
      prodeRows,
      resultRows,
    ] = await Promise.all([
      readRange(SHEET_TABS.USERS, 'A2:S'),
      readRange(SHEET_TABS.VENUES, 'A2:M'),
      readRange(SHEET_TABS.COURTS, 'A2:I'),
      readRange(SHEET_TABS.MATCHES, 'A2:Z'),
      readRange(SHEET_TABS.PARTICIPANTS, 'A2:J'),
      readRange(SHEET_TABS.RATINGS, 'A2:L'),
      readRange(SHEET_TABS.AVAILABILITY, 'A2:L'),
      readRangeSafe(SHEET_TABS.PRODE, 'A2:K'),
      readRangeSafe(SHEET_TABS.RESULTADOS, 'A2:K'),
    ]);

    return {
      storageMode: 'google-sheets',
      db: {
        users: userRows.filter((r) => r[0]).map(rowToUser),
        venues: venueRows.filter((r) => r[0]).map(rowToVenue),
        courts: courtRows.filter((r) => r[0]).map(rowToCourt),
        matches: matchRows.filter((r) => r[0]).map(rowToMatch),
        participants: participantRows.filter((r) => r[0]).map(rowToParticipant),
        ratings: ratingRows.filter((r) => r[0]).map(rowToRating),
        availability: availRows.filter((r) => r[0]).map(rowToAvailability),
        prode: prodeRows.filter((r) => r[0]).map(rowToProde),
        resultados: resultRows.filter((r) => r[0]).map(rowToResult),
      },
    };
  } catch (err) {
    console.error(
      'Fallo leyendo Google Sheets, usando respaldo local de contingencia:',
      err
    );
    const db = readLocalDb();
    return {
      storageMode: 'pilot-local',
      db: {
        ...db,
        prode: db.prode || [],
        resultados: db.resultados || [],
      },
    };
  }
}

export async function saveUser(user: UserProfile, isNew: boolean) {
  if (!isGoogleSheetsConfigured()) {
    const db = readLocalDb();
    if (isNew) {
      db.users.push(user);
    } else {
      db.users = db.users.map((u) => (u.id === user.id ? user : u));
    }
    writeLocalDb(db);
    return;
  }

  if (isNew) {
    await appendRow(SHEET_TABS.USERS, userToRow(user));
  } else {
    const { db } = await loadDatabase();
    const updated = db.users.map((u) => (u.id === user.id ? user : u));
    await rewriteTab(
      SHEET_TABS.USERS,
      SHEET_HEADERS[SHEET_TABS.USERS],
      updated.map(userToRow)
    );
  }
}

export async function saveVenue(venue: Venue) {
  if (!isGoogleSheetsConfigured()) {
    const db = readLocalDb();
    db.venues.push(venue);
    writeLocalDb(db);
    return;
  }
  await appendRow(SHEET_TABS.VENUES, venueToRow(venue));
}

export async function saveCourt(court: Court) {
  if (!isGoogleSheetsConfigured()) {
    const db = readLocalDb();
    db.courts.push(court);
    writeLocalDb(db);
    return;
  }
  await appendRow(SHEET_TABS.COURTS, courtToRow(court));
}

export async function saveMatch(
  match: Omit<MatchBooking, 'participants'>,
  isNew: boolean
) {
  if (!isGoogleSheetsConfigured()) {
    const db = readLocalDb();
    if (isNew) {
      db.matches.unshift(match);
    } else {
      db.matches = db.matches.map((m) => (m.id === match.id ? match : m));
    }
    writeLocalDb(db);
    return;
  }

  if (isNew) {
    await appendRow(SHEET_TABS.MATCHES, matchToRow(match));
  } else {
    const { db } = await loadDatabase();
    const updated = db.matches.map((m) => (m.id === match.id ? match : m));
    await rewriteTab(
      SHEET_TABS.MATCHES,
      SHEET_HEADERS[SHEET_TABS.MATCHES],
      updated.map(matchToRow)
    );
  }
}

export async function saveParticipantsAndSyncMatch(
  matchId: string,
  updater: (
    currentParticipants: MatchParticipant[]
  ) => { nextParticipants: MatchParticipant[]; error?: string }
): Promise<{ error?: string }> {
  const { storageMode, db } = await loadDatabase();
  const match = db.matches.find((m) => m.id === matchId);
  if (!match) return { error: 'Partido no encontrado.' };

  const matchParticipants = db.participants.filter((p) => p.matchId === matchId);
  const { nextParticipants, error } = updater(matchParticipants);
  if (error) return { error };

  const totalOcupado = nextParticipants.reduce(
    (acc, p) => acc + 1 + (p.invitadosCount || 0),
    0
  );
  if (totalOcupado > match.cupoTotal) {
    return {
      error: `No alcanzan los cupos libres. Quedan ${Math.max(
        0,
        match.cupoTotal - match.cupoOcupado
      )} lugares disponibles.`,
    };
  }

  let nextEstado: MatchEstado = match.estado;
  if (match.estado === 'abierto' && totalOcupado >= match.cupoTotal) {
    nextEstado = 'completo';
  } else if (match.estado === 'completo' && totalOcupado < match.cupoTotal) {
    nextEstado = 'abierto';
  }

  const updatedMatch: Omit<MatchBooking, 'participants'> = {
    ...match,
    cupoOcupado: totalOcupado,
    estado: nextEstado,
  };

  const otherParticipants = db.participants.filter((p) => p.matchId !== matchId);
  const allParticipants = [...otherParticipants, ...nextParticipants];

  if (storageMode === 'pilot-local') {
    db.participants = allParticipants;
    db.matches = db.matches.map((m) => (m.id === matchId ? updatedMatch : m));
    writeLocalDb(db);
    return {};
  }

  await rewriteTab(
    SHEET_TABS.PARTICIPANTS,
    SHEET_HEADERS[SHEET_TABS.PARTICIPANTS],
    allParticipants.map(participantToRow)
  );
  const updatedMatches = db.matches.map((m) =>
    m.id === matchId ? updatedMatch : m
  );
  await rewriteTab(
    SHEET_TABS.MATCHES,
    SHEET_HEADERS[SHEET_TABS.MATCHES],
    updatedMatches.map(matchToRow)
  );
  return {};
}

export async function saveRatingAndRecalculate(rating: PlayerRating) {
  const { storageMode, db } = await loadDatabase();
  db.ratings.push(rating);

  const userRatings = db.ratings.filter((r) => r.evaluadoId === rating.evaluadoId);
  const targetUser = db.users.find((u) => u.id === rating.evaluadoId);
  if (targetUser && userRatings.length > 0) {
    const avg = (vals: number[]) =>
      Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;

    // Pondera historial previo + nuevas calificaciones
    targetUser.ratingNivel = avg([
      targetUser.ratingNivel,
      ...userRatings.map((r) => r.nivelReal),
    ]);
    targetUser.ratingPuntualidad = avg([
      targetUser.ratingPuntualidad,
      ...userRatings.map((r) => r.puntualidad),
    ]);
    targetUser.ratingConducta = avg([
      targetUser.ratingConducta,
      ...userRatings.map((r) => r.conducta),
    ]);
  }

  if (storageMode === 'pilot-local') {
    writeLocalDb(db);
    return;
  }

  await appendRow(SHEET_TABS.RATINGS, ratingToRow(rating));
  if (targetUser) {
    await rewriteTab(
      SHEET_TABS.USERS,
      SHEET_HEADERS[SHEET_TABS.USERS],
      db.users.map(userToRow)
    );
  }
}

export async function saveAvailabilityPost(post: AvailabilityPost) {
  const { storageMode, db } = await loadDatabase();
  // Reemplaza publicación previa del mismo usuario para no duplicar
  const nextAvail = [
    post,
    ...db.availability.filter((a) => a.userId !== post.userId),
  ];

  // También marca disponibleHoy en el perfil
  const nextUsers = db.users.map((u) =>
    u.id === post.userId
      ? {
          ...u,
          disponibleHoy: post.franja === 'hoy' ? true : u.disponibleHoy,
          disponibilidad: Array.from(new Set([...u.disponibilidad, post.franja])),
        }
      : u
  );

  if (storageMode === 'pilot-local') {
    db.availability = nextAvail;
    db.users = nextUsers;
    writeLocalDb(db);
    return;
  }

  await rewriteTab(
    SHEET_TABS.AVAILABILITY,
    SHEET_HEADERS[SHEET_TABS.AVAILABILITY],
    nextAvail.map(availabilityToRow)
  );
  await rewriteTab(
    SHEET_TABS.USERS,
    SHEET_HEADERS[SHEET_TABS.USERS],
    nextUsers.map(userToRow)
  );
}

export function hydrateMatches(
  matches: Omit<MatchBooking, 'participants'>[],
  participants: MatchParticipant[]
): MatchBooking[] {
  return matches.map((m) => ({
    ...m,
    participants: participants.filter((p) => p.matchId === m.id),
  }));
}

export async function saveProdePrediction(prediction: ProdePrediction) {
  const { storageMode, db } = await loadDatabase();
  const existingList = (db.prode || []).filter(
    (p) => !(p.matchId === prediction.matchId && p.userId === prediction.userId)
  );
  const nextProde = [prediction, ...existingList];

  if (storageMode === 'pilot-local') {
    db.prode = nextProde;
    writeLocalDb(db);
    return;
  }

  await ensureSheetTab(SHEET_TABS.PRODE, SHEET_HEADERS[SHEET_TABS.PRODE]);
  await rewriteTab(
    SHEET_TABS.PRODE,
    SHEET_HEADERS[SHEET_TABS.PRODE],
    nextProde.map(prodeToRow)
  );
}

export function calculateProdePoints(
  pred: ProdePrediction,
  result: MatchResult
): number {
  let pts = 5; // Participación ("Todos Ganan")
  const predWinner: MatchResult['ganador'] =
    pred.golesClaro > pred.golesOscuro
      ? 'claro'
      : pred.golesOscuro > pred.golesClaro
      ? 'oscuro'
      : 'empate';

  if (
    pred.golesClaro === result.golesClaro &&
    pred.golesOscuro === result.golesOscuro
  ) {
    pts += 30; // Resultado exacto
  } else if (predWinner === result.ganador) {
    pts += 10; // Acertó ganador / empate
  }

  if (
    result.mvpNombre &&
    pred.mvpNombre &&
    pred.mvpNombre.trim().toLowerCase() === result.mvpNombre.trim().toLowerCase()
  ) {
    pts += 15; // Acertó MVP / Goleador
  }

  return pts;
}

export async function saveMatchResultAndScoreProde(result: MatchResult) {
  const { storageMode, db } = await loadDatabase();

  const nextResultados = [
    result,
    ...(db.resultados || []).filter((r) => r.matchId !== result.matchId),
  ];

  const nextProde = (db.prode || []).map((p) => {
    if (p.matchId !== result.matchId) return p;
    return {
      ...p,
      puntosGanados: calculateProdePoints(p, result),
      evaluado: true,
    };
  });

  // Marca el partido como jugado automáticamente si no lo estaba
  const nextMatches = db.matches.map((m) =>
    m.id === result.matchId ? { ...m, estado: 'jugado' as MatchEstado } : m
  );

  if (storageMode === 'pilot-local') {
    db.resultados = nextResultados;
    db.prode = nextProde;
    db.matches = nextMatches;
    writeLocalDb(db);
    return;
  }

  await ensureSheetTab(
    SHEET_TABS.RESULTADOS,
    SHEET_HEADERS[SHEET_TABS.RESULTADOS]
  );
  await ensureSheetTab(SHEET_TABS.PRODE, SHEET_HEADERS[SHEET_TABS.PRODE]);

  await rewriteTab(
    SHEET_TABS.RESULTADOS,
    SHEET_HEADERS[SHEET_TABS.RESULTADOS],
    nextResultados.map(resultToRow)
  );
  await rewriteTab(
    SHEET_TABS.PRODE,
    SHEET_HEADERS[SHEET_TABS.PRODE],
    nextProde.map(prodeToRow)
  );
  await rewriteTab(
    SHEET_TABS.MATCHES,
    SHEET_HEADERS[SHEET_TABS.MATCHES],
    nextMatches.map(matchToRow)
  );
}
