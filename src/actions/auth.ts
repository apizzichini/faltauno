'use server';

import { revalidatePath } from 'next/cache';
import { loadDatabase, saveUser } from '@/lib/dataStore';
import { hashPassword, verifyPassword } from '@/lib/password';
import { createSession, destroySession, getSession } from '@/lib/session';
import { getArgentinaTimestamp } from '@/lib/timestamp';
import type {
  DisponibilidadFranja,
  Nivel,
  Posicion,
  UserProfile,
  UserRole,
} from '@/types/faltauno';

export async function loginAction(input: { email: string; password: string }) {
  const email = input.email.trim().toLowerCase();
  const password = input.password;

  if (!email || !password) {
    return { error: 'Completá tu email y contraseña.' };
  }

  const { db } = await loadDatabase();
  const user = db.users.find((u) => u.email.toLowerCase() === email);

  if (!user || !verifyPassword(password, user.passwordHash)) {
    return {
      error:
        'Email o contraseña incorrectos. Tip: probá el botón de Acceso Demo o creá tu cuenta en 30 segundos.',
    };
  }

  if (user.estado !== 'Activo') {
    return { error: 'Tu usuario se encuentra suspendido. Contactá soporte.' };
  }

  await createSession({
    id: user.id,
    email: user.email,
    nombre: user.nombre,
    apodo: user.apodo,
    rol: user.rol,
    barrio: user.barrio,
    posicion: user.posicion,
  });

  revalidatePath('/');
  return { success: true };
}

export async function demoLoginAction(role: 'jugador' | 'complejo') {
  const { db } = await loadDatabase();
  const targetId =
    role === 'complejo' ? 'usr-demo-complejo' : 'usr-demo-jugador';
  const user =
    db.users.find((u) => u.id === targetId) ||
    db.users.find((u) => u.rol === role) ||
    db.users[0];

  if (!user) {
    return { error: 'No se encontró un usuario demo disponible.' };
  }

  await createSession({
    id: user.id,
    email: user.email,
    nombre: user.nombre,
    apodo: user.apodo,
    rol: user.rol,
    barrio: user.barrio,
    posicion: user.posicion,
  });

  revalidatePath('/');
  return { success: true, nombre: user.nombre };
}

export async function registerAction(input: {
  email: string;
  password: string;
  nombre: string;
  apodo: string;
  whatsapp: string;
  rol: UserRole;
  barrio: string;
  posicion: Exclude<Posicion, 'Cualquiera'>;
  nivelDeclarado: Nivel;
}) {
  const email = input.email.trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return { error: 'Ingresá un email válido.' };
  }
  if (!input.password || input.password.length < 4) {
    return { error: 'La contraseña debe tener al menos 4 caracteres.' };
  }
  if (!input.nombre.trim()) {
    return { error: 'Ingresá tu nombre completo.' };
  }

  const { db } = await loadDatabase();
  const exists = db.users.some((u) => u.email.toLowerCase() === email);
  if (exists) {
    return { error: 'Ya existe una cuenta registrada con ese email.' };
  }

  const cleanPhone = input.whatsapp.replace(/[^\d]/g, '');
  const newUser: UserProfile = {
    id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    email,
    passwordHash: hashPassword(input.password),
    nombre: input.nombre.trim(),
    apodo: input.apodo.trim() || input.nombre.trim().split(' ')[0],
    whatsapp: cleanPhone || '5491100000000',
    rol: input.rol === 'complejo' ? 'complejo' : 'jugador',
    barrio: input.barrio || 'San Antonio de Padua',
    posicion: input.posicion || 'Mediocampista',
    nivelDeclarado: input.nivelDeclarado || 'Intermedio',
    disponibleHoy: true,
    disponibilidad: ['hoy', 'noche'],
    ratingNivel: 4.5,
    ratingPuntualidad: 5.0,
    ratingConducta: 5.0,
    partidosJugados: 0,
    bio:
      input.rol === 'complejo'
        ? 'Administrador de complejo deportivo en Zona Oeste.'
        : 'Nuevo jugador en Falta Uno listo para sumarse a partidos.',
    estado: 'Activo',
    createdAt: getArgentinaTimestamp(),
  };

  await saveUser(newUser, true);

  await createSession({
    id: newUser.id,
    email: newUser.email,
    nombre: newUser.nombre,
    apodo: newUser.apodo,
    rol: newUser.rol,
    barrio: newUser.barrio,
    posicion: newUser.posicion,
  });

  revalidatePath('/');
  return { success: true };
}

export async function logoutAction() {
  await destroySession();
  revalidatePath('/');
  return { success: true };
}

export async function updateProfileAction(input: {
  nombre: string;
  apodo: string;
  whatsapp: string;
  barrio: string;
  posicion: Exclude<Posicion, 'Cualquiera'>;
  nivelDeclarado: Nivel;
  disponibleHoy: boolean;
  disponibilidad: DisponibilidadFranja[];
  bio: string;
}) {
  const session = await getSession();
  if (!session) return { error: 'Tenés que iniciar sesión primero.' };

  const { db } = await loadDatabase();
  const current = db.users.find((u) => u.id === session.user.id);
  if (!current) return { error: 'Usuario no encontrado.' };

  const updated: UserProfile = {
    ...current,
    nombre: input.nombre.trim() || current.nombre,
    apodo: input.apodo.trim() || current.apodo,
    whatsapp: input.whatsapp.replace(/[^\d]/g, '') || current.whatsapp,
    barrio: input.barrio || current.barrio,
    posicion: input.posicion || current.posicion,
    nivelDeclarado: input.nivelDeclarado || current.nivelDeclarado,
    disponibleHoy: input.disponibleHoy,
    disponibilidad: input.disponibilidad,
    bio: input.bio.trim(),
  };

  await saveUser(updated, false);
  await createSession({
    id: updated.id,
    email: updated.email,
    nombre: updated.nombre,
    apodo: updated.apodo,
    rol: updated.rol,
    barrio: updated.barrio,
    posicion: updated.posicion,
  });

  revalidatePath('/');
  return { success: true };
}
