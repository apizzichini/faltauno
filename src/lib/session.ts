import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import type { SessionUser } from '@/types/faltauno';

const secretKey =
  process.env.JWT_SECRET || 'falta-uno-zona-oeste-secret-jwt-key-2026-secure';
const key = new TextEncoder().encode(secretKey);

export async function encryptSession(payload: { user: SessionUser }) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(key);
}

export async function decryptSession(
  input: string
): Promise<{ user: SessionUser } | null> {
  try {
    const { payload } = await jwtVerify(input, key, {
      algorithms: ['HS256'],
    });
    return payload as unknown as { user: SessionUser };
  } catch {
    return null;
  }
}

export async function createSession(user: SessionUser) {
  const token = await encryptSession({ user });
  const cookieStore = await cookies();
  cookieStore.set('faltauno_session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 7 días
  });
}

export async function getSession(): Promise<{ user: SessionUser } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get('faltauno_session')?.value;
  if (!token) return null;
  return await decryptSession(token);
}

export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.set('faltauno_session', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}
