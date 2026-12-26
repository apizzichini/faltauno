'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  Building2,
  Loader2,
  LogIn,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  demoLoginAction,
  loginAction,
  registerAction,
} from '@/actions/auth';
import {
  ZONAS_OESTE,
  type Nivel,
  type Posicion,
  type UserRole,
} from '@/types/faltauno';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  initialMode?: 'login' | 'register';
}

export default function AuthModal({
  open,
  onClose,
  initialMode = 'login',
}: AuthModalProps) {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [loading, setLoading] = useState(false);

  // Login fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Register fields
  const [nombre, setNombre] = useState('');
  const [apodo, setApodo] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [rol, setRol] = useState<UserRole>('jugador');
  const [barrio, setBarrio] = useState<string>('San Antonio de Padua');
  const [posicion, setPosicion] =
    useState<Exclude<Posicion, 'Cualquiera'>>('Mediocampista');
  const [nivelDeclarado, setNivelDeclarado] = useState<Nivel>('Intermedio');

  if (!open) return null;

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await loginAction({ email, password });
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success('¡Bienvenido a Falta Uno!');
        router.refresh();
        onClose();
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await registerAction({
        email,
        password,
        nombre,
        apodo,
        whatsapp,
        rol,
        barrio,
        posicion,
        nivelDeclarado,
      });
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success('¡Cuenta creada con éxito! Ya podés reservar y sumarte.');
        router.refresh();
        onClose();
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleDemo(role: 'jugador' | 'complejo') {
    setLoading(true);
    try {
      const res = await demoLoginAction(role);
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success(
          role === 'complejo'
            ? `Ingresaste como Complejo Demo (${res.nombre})`
            : `Ingresaste como Jugador Demo (${res.nombre})`
        );
        router.refresh();
        onClose();
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-lg bg-[#0b130f] border border-emerald-900/60 rounded-2xl shadow-2xl overflow-hidden my-auto fade-in">
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-800/80 flex items-center justify-between bg-pitch-950/60">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-pitch-950 font-extrabold text-lg">
              ⚽
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">
                {mode === 'login' ? 'Ingresar a Falta Uno' : 'Crear tu cuenta'}
              </h3>
              <p className="text-xs text-emerald-300/75">
                Logueate para reservar turnos, armar partidos y calificar
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switch */}
        <div className="px-6 pt-5">
          <div className="grid grid-cols-2 gap-1.5 bg-zinc-950 p-1 rounded-xl border border-zinc-800">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                mode === 'login'
                  ? 'bg-emerald-500 text-pitch-950 shadow'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <LogIn className="w-4 h-4" /> Ya tengo cuenta
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                mode === 'register'
                  ? 'bg-emerald-500 text-pitch-950 shadow'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <UserPlus className="w-4 h-4" /> Registrarme
            </button>
          </div>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tuemail@ejemplo.com"
                  className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                  Contraseña
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-pitch-950 font-extrabold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <LogIn className="w-4 h-4" />
                )}
                Ingresar
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              {/* Tipo de usuario */}
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                  ¿Cómo vas a usar Falta Uno?
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setRol('jugador')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      rol === 'jugador'
                        ? 'bg-emerald-950/60 border-emerald-500 text-white'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                    }`}
                  >
                    <Users className="w-4 h-4 text-emerald-400 mb-1" />
                    <p className="text-xs font-bold">Jugador / Capitán</p>
                    <p className="text-[11px] text-zinc-400">
                      Sumarte a partidos y reservar
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRol('complejo')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      rol === 'complejo'
                        ? 'bg-emerald-950/60 border-emerald-500 text-white'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                    }`}
                  >
                    <Building2 className="w-4 h-4 text-emerald-400 mb-1" />
                    <p className="text-xs font-bold">Estadio / Complejo</p>
                    <p className="text-[11px] text-zinc-400">
                      Cargar canchas y turnos
                    </p>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Nombre y apellido *
                  </label>
                  <input
                    type="text"
                    required
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Ej: Agustín Gómez"
                    className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Apodo / Nombre del predio
                  </label>
                  <input
                    type="text"
                    value={apodo}
                    onChange={(e) => setApodo(e.target.value)}
                    placeholder="Ej: Agus / Complejo Oeste"
                    className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="vos@mail.com"
                    className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Contraseña *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mín. 4 caracteres"
                    className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    WhatsApp (para coordinar)
                  </label>
                  <input
                    type="text"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="11 6543-2100"
                    className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Zona / Barrio
                  </label>
                  <select
                    value={barrio}
                    onChange={(e) => setBarrio(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  >
                    {ZONAS_OESTE.map((z) => (
                      <option key={z} value={z}>
                        {z}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {rol === 'jugador' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">
                      Posición habitual
                    </label>
                    <select
                      value={posicion}
                      onChange={(e) =>
                        setPosicion(
                          e.target.value as Exclude<Posicion, 'Cualquiera'>
                        )
                      }
                      className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-sm text-white outline-none"
                    >
                      <option value="Arquero">Arquero</option>
                      <option value="Defensor">Defensor</option>
                      <option value="Mediocampista">Mediocampista</option>
                      <option value="Delantero">Delantero</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">
                      Nivel declarado
                    </label>
                    <select
                      value={nivelDeclarado}
                      onChange={(e) =>
                        setNivelDeclarado(e.target.value as Nivel)
                      }
                      className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-sm text-white outline-none"
                    >
                      <option value="Recreativo">Recreativo</option>
                      <option value="Intermedio">Intermedio</option>
                      <option value="Competitivo">Competitivo</option>
                    </select>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-pitch-950 font-extrabold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <UserPlus className="w-4 h-4" />
                )}
                Crear cuenta e ingresar
              </button>
            </form>
          )}

          {/* Accesos rápidos Modo Piloto Demo */}
          <div className="pt-4 border-t border-zinc-800/80 space-y-2.5">
            <p className="text-[11px] uppercase tracking-wider font-bold text-zinc-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Acceso rápido Prueba Piloto (1 clic)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemo('jugador')}
                className="py-2.5 px-3 rounded-xl bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-700/60 text-emerald-300 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                ⚽ Entrar como Jugador Demo
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemo('complejo')}
                className="py-2.5 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                🏟️ Entrar como Estadio Demo
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
