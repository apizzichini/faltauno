import { google } from 'googleapis';

export function isGoogleSheetsConfigured(): boolean {
  const sheetId = process.env.GOOGLE_SHEET_ID;
  const clientEmail =
    process.env.GOOGLE_CLIENT_EMAIL || process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY;

  return Boolean(
    sheetId &&
      sheetId.trim() !== '' &&
      clientEmail &&
      clientEmail.trim() !== '' &&
      privateKey &&
      privateKey.trim() !== ''
  );
}

export async function getGoogleSheetsClient() {
  const clientEmail =
    process.env.GOOGLE_CLIENT_EMAIL || process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: clientEmail,
      private_key: privateKey,
    },
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  return google.sheets({ version: 'v4', auth });
}

export function getSpreadsheetId(): string {
  return process.env.GOOGLE_SHEET_ID || '';
}

export const SHEET_TABS = {
  USERS: 'Usuarios',
  VENUES: 'Estadios',
  COURTS: 'Canchas',
  MATCHES: 'Partidos',
  PARTICIPANTS: 'Inscripciones',
  RATINGS: 'Calificaciones',
  AVAILABILITY: 'Disponibilidad',
  PRODE: 'Prode',
  RESULTADOS: 'Resultados',
} as const;
