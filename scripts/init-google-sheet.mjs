/**
 * Inicializador y sembrador automático de Google Sheets para Falta Uno (Prueba Piloto)
 * Uso:
 *   1) Completá .env.local con GOOGLE_SHEET_ID, GOOGLE_CLIENT_EMAIL y GOOGLE_PRIVATE_KEY
 *   2) Corré: npm run sheets:init
 *
 * Crea automáticamente las 7 pestañas con sus encabezados exactos.
 * Si las pestañas están vacías, carga automáticamente los datos iniciales de ejemplo
 * (usuarios demo, estadios, canchas y partidos) para que la app funcione desde el minuto 1.
 */

import fs from 'fs';
import path from 'path';
import { google } from 'googleapis';

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf-8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let val = trimmed.slice(eqIndex + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function offsetDate(daysOffset) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(d.getDate()).padStart(2, '0')}`;
}

const TABS = {
  Usuarios: [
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
  Estadios: [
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
  Canchas: [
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
  Partidos: [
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
  Inscripciones: [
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
  Calificaciones: [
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
  Disponibilidad: [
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
  Prode: [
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
  Resultados: [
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

function buildInitialRows() {
  const today = offsetDate(0);
  const tomorrow = offsetDate(1);
  const yesterday = offsetDate(-1);

  return {
    Usuarios: [
      ['usr-demo-jugador', 'jugador@faltauno.app', '123456', 'Agustín Gómez', 'Agus', '5491165432100', 'jugador', 'San Antonio de Padua', 'Mediocampista', 'Intermedio', 'true', 'hoy|noche|finde', '4.6', '4.9', '4.9', '18', 'Juego todos los martes y jueves por Zona Oeste. Buena onda y puntual.', 'Activo', yesterday],
      ['usr-demo-complejo', 'complejo@faltauno.app', '123456', 'Martín Pereyra', 'Tincho (La Canchita)', '5491155001122', 'complejo', 'San Antonio de Padua', 'Arquero', 'Intermedio', 'false', 'noche', '4.5', '5.0', '4.9', '24', 'Encargado de Complejo La Canchita de Padua. Canchas techadas y bufet.', 'Activo', yesterday],
      ['usr-lucas', 'lucas.padua@faltauno.app', '123456', 'Lucas Fernández', 'Lucho', '5491144228899', 'jugador', 'Ituzaingó', 'Arquero', 'Competitivo', 'true', 'hoy|noche', '4.8', '4.9', '5.0', '32', 'Atajo F5 y F7 por Ituzaingó, Castelar y Padua.', 'Activo', yesterday],
      ['usr-nico', 'nico.castelar@faltauno.app', '123456', 'Nicolás Roldán', 'Nico', '5491133997766', 'jugador', 'Castelar', 'Delantero', 'Intermedio', 'true', 'hoy|finde', '4.4', '4.6', '4.7', '15', 'Juego de 9 o por afuera después de las 19hs.', 'Activo', yesterday],
      ['usr-rami', 'ramiro.merlo@faltauno.app', '123456', 'Ramiro Acuña', 'Rama', '5491167119022', 'jugador', 'Merlo', 'Mediocampista', 'Competitivo', 'true', 'hoy|noche|finde', '4.9', '4.7', '4.8', '27', 'Volante con despliegue para F7 o F11.', 'Activo', yesterday],
    ],
    Estadios: [
      ['ven-padua', 'usr-demo-complejo', 'Complejo La Canchita de Padua', 'San Antonio de Padua', 'Av. Rivadavia 24150, San Antonio de Padua', '5491155001122', 'LACANCHITA.PADUA.MP', 'Césped sintético de última generación con canchas techadas, vestuarios y bufet.', 'Techada|Vestuarios|Bufet|Estacionamiento|Parrilla', '16:00', '00:00', '4.8', 'true'],
      ['ven-ituzaingo', 'usr-demo-complejo', 'Estadio Oeste F7 Ituzaingó', 'Ituzaingó', 'Av. Santa Rosa 1680, Ituzaingó Norte', '5491155003344', 'ESTADIO.OESTE.ITU', 'Especialistas en Fútbol 7 y Fútbol 5 con iluminación LED profesional.', 'Iluminación LED|Vestuarios|Estacionamiento|Bar', '16:00', '00:00', '4.7', 'true'],
      ['ven-castelar', 'usr-demo-complejo', 'El Templo Fútbol Castelar', 'Castelar', 'Av. Arias 2840, Castelar Norte', '5491155007788', 'ELTEMPLO.CASTELAR', 'A metros de la estación Castelar. Césped FIFA Quality.', 'Techada|Pecheras gratis|Vestuarios|Bufet', '16:00', '23:30', '4.9', 'true'],
    ],
    Canchas: [
      ['crt-padua-1', 'ven-padua', 'Cancha 1 — Techada VIP', 'F5', 'Sintético caucho', 'true', 'true', '45000', 'true'],
      ['crt-padua-2', 'ven-padua', 'Cancha 2 — F7 Descubierta', 'F7', 'Sintético FIFA', 'false', 'true', '63000', 'true'],
      ['crt-itu-1', 'ven-ituzaingo', 'Cancha Central F7', 'F7', 'Sintético profesional', 'false', 'true', '70000', 'true'],
      ['crt-castelar-1', 'ven-castelar', 'Estadio Techado A', 'F5', 'Sintético FIFA Quality', 'true', 'true', '50000', 'true'],
    ],
    Partidos: [
      ['mat-hoy-padua', 'crt-padua-1', 'ven-padua', 'Complejo La Canchita de Padua', 'Cancha 1 — Techada VIP', 'San Antonio de Padua', 'Av. Rivadavia 24150, San Antonio de Padua', today, '21:00', '22:00', 'F5', 'Intermedio', 'abierto', '10', '8', '45000', '4500', 'false', 'true', 'Arquero|Defensor', 'usr-demo-jugador', 'Agustín Gómez', '5491165432100', 'LACANCHITA.PADUA.MP', 'Nos faltan 2 para cerrar el F5 techado. Puntualidad 20:50.', today],
      ['mat-hoy-itu', 'crt-itu-1', 'ven-ituzaingo', 'Estadio Oeste F7 Ituzaingó', 'Cancha Central F7', 'Ituzaingó', 'Av. Santa Rosa 1680, Ituzaingó Norte', today, '20:00', '21:00', 'F7', 'Competitivo', 'abierto', '14', '13', '70000', '5000', 'false', 'true', 'Mediocampista|Delantero', 'usr-rami', 'Ramiro Acuña', '5491167119022', 'ESTADIO.OESTE.ITU', '¡Literalmente FALTA UNO! Partido intenso con total Fair Play.', today],
      ['mat-manana-castelar', 'crt-castelar-1', 'ven-castelar', 'El Templo Fútbol Castelar', 'Estadio Techado A', 'Castelar', 'Av. Arias 2840, Castelar Norte', tomorrow, '19:00', '20:00', 'F5', 'Recreativo', 'abierto', '10', '6', '50000', '0', 'true', 'true', 'Arquero|Cualquiera', 'usr-nico', 'Nicolás Roldán', '5491133997766', 'ELTEMPLO.CASTELAR', 'Partido cumple de un amigo — sin cargo para completar los equipos.', today],
      ['mat-ayer-jugado', 'crt-padua-1', 'ven-padua', 'Complejo La Canchita de Padua', 'Cancha 1 — Techada VIP', 'San Antonio de Padua', 'Av. Rivadavia 24150, San Antonio de Padua', yesterday, '20:00', '21:00', 'F5', 'Intermedio', 'jugado', '10', '10', '45000', '4500', 'false', 'true', 'Cualquiera', 'usr-demo-jugador', 'Agustín Gómez', '5491165432100', 'LACANCHITA.PADUA.MP', 'Partidazo de ayer. ¡Ya podés calificar en la pestaña Calificar!', yesterday],
    ],
    Inscripciones: [
      ['par-1', 'mat-hoy-padua', 'usr-demo-jugador', 'Agustín Gómez', 'Agus', 'Mediocampista', '5', 'Grupo base Padua', 'senado', today],
      ['par-2', 'mat-hoy-padua', 'usr-nico', 'Nicolás Roldán', 'Nico', 'Delantero', '1', 'Primo Franco', 'pendiente', today],
      ['par-3', 'mat-hoy-itu', 'usr-rami', 'Ramiro Acuña', 'Rama', 'Mediocampista', '11', 'Patota Ituzaingó', 'pagado', today],
      ['par-4', 'mat-hoy-itu', 'usr-lucas', 'Lucas Fernández', 'Lucho', 'Arquero', '0', '', 'bonificado', today],
      ['par-5', 'mat-manana-castelar', 'usr-nico', 'Nicolás Roldán', 'Nico', 'Delantero', '5', 'Amigos del cumple', 'bonificado', today],
      ['par-6', 'mat-ayer-jugado', 'usr-demo-jugador', 'Agustín Gómez', 'Agus', 'Mediocampista', '0', '', 'pagado', yesterday],
      ['par-7', 'mat-ayer-jugado', 'usr-lucas', 'Lucas Fernández', 'Lucho', 'Arquero', '0', '', 'pagado', yesterday],
      ['par-8', 'mat-ayer-jugado', 'usr-nico', 'Nicolás Roldán', 'Nico', 'Delantero', '0', '', 'pagado', yesterday],
      ['par-9', 'mat-ayer-jugado', 'usr-rami', 'Ramiro Acuña', 'Rama', 'Mediocampista', '6', 'Resto del grupo', 'pagado', yesterday],
    ],
    Calificaciones: [
      ['rat-1', 'mat-ayer-jugado', 'F5 en La Canchita de Padua', 'usr-lucas', 'Lucas Fernández', 'usr-demo-jugador', 'Agustín Gómez', '5', '5', '5', 'Excelente organizador, muy puntual y buena onda.', yesterday],
    ],
    Disponibilidad: [
      ['av-1', 'usr-lucas', 'Lucas Fernández', 'Lucho', 'Ituzaingó', 'Arquero', 'Competitivo', 'hoy', 'Libre hoy después de las 20:30hs por Padua, Ituzaingó o Castelar.', '5491144228899', 'true', today],
      ['av-2', 'usr-rami', 'Ramiro Acuña', 'Rama', 'Merlo', 'Mediocampista', 'Competitivo', 'noche', 'Me prendo de noche lunes a viernes en Merlo, Padua o Morón.', '5491167119022', 'true', today],
    ],
    Prode: [
      ['prd-1', 'mat-ayer-jugado', 'usr-demo-jugador', 'Agustín Gómez', 'Agus', '6', '4', 'Nicolás Roldán', '45', 'true', yesterday],
      ['prd-2', 'mat-ayer-jugado', 'usr-lucas', 'Lucas Fernández', 'Lucho', '5', '3', 'Agustín Gómez', '15', 'true', yesterday],
      ['prd-3', 'mat-ayer-jugado', 'usr-nico', 'Nicolás Roldán', 'Nico', '4', '6', 'Ramiro Acuña', '5', 'true', yesterday],
      ['prd-4', 'mat-hoy-padua', 'usr-lucas', 'Lucas Fernández', 'Lucho', '7', '5', 'Agustín Gómez', '0', 'false', today],
    ],
    Resultados: [
      ['res-1', 'mat-ayer-jugado', '6', '4', 'claro', 'Nicolás Roldán', 'Se jugó por la Coca — Ganador +20 pts / Perdedor +8 pts Garra', 'usr-demo-jugador|usr-lucas', 'usr-nico|usr-rami', 'usr-demo-jugador', yesterday],
    ],
  };
}

async function main() {
  loadEnvLocal();
  const spreadsheetId = process.env.GOOGLE_SHEET_ID;
  const clientEmail =
    process.env.GOOGLE_CLIENT_EMAIL || process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (!spreadsheetId || !clientEmail || !privateKey) {
    console.error(
      '❌ Faltan variables en .env.local: GOOGLE_SHEET_ID, GOOGLE_CLIENT_EMAIL y GOOGLE_PRIVATE_KEY.'
    );
    process.exit(1);
  }

  const auth = new google.auth.GoogleAuth({
    credentials: { client_email: clientEmail, private_key: privateKey },
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
  const sheets = google.sheets({ version: 'v4', auth });

  const meta = await sheets.spreadsheets.get({ spreadsheetId });
  const existingTitles = new Set(
    (meta.data.sheets || []).map((s) => s.properties?.title).filter(Boolean)
  );

  const requests = Object.keys(TABS)
    .filter((title) => !existingTitles.has(title))
    .map((title) => ({ addSheet: { properties: { title } } }));

  if (requests.length > 0) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: { requests },
    });
    console.log(`✅ Se crearon ${requests.length} pestañas nuevas.`);
  }

  const seedRows = buildInitialRows();

  for (const [tab, headers] of Object.entries(TABS)) {
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${tab}!A1`,
      valueInputOption: 'USER_ENTERED',
      requestBody: { values: [headers] },
    });

    const existingData = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${tab}!A2:A5`,
    });
    const hasData = (existingData.data.values || []).length > 0;

    if (!hasData && seedRows[tab] && seedRows[tab].length > 0) {
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `${tab}!A2`,
        valueInputOption: 'USER_ENTERED',
        requestBody: { values: seedRows[tab] },
      });
      console.log(
        `📋 Pestaña "${tab}": encabezados + ${seedRows[tab].length} registros iniciales cargados.`
      );
    } else {
      console.log(`📋 Pestaña "${tab}": encabezados listos (datos existentes conservados).`);
    }
  }

  console.log('\n🎉 ¡Google Sheet de Falta Uno inicializado y listo para usar!');
  console.log('   Reiniciá "npm run dev" y vas a ver el indicador "Sheets" arriba a la derecha.');
}

main().catch((err) => {
  console.error('❌ Error inicializando Google Sheets:', err.message || err);
  process.exit(1);
});
