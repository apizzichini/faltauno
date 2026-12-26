'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  CheckCircle2,
  LayoutGrid,
  Loader2,
  MessageCircle,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { joinMatchAction, leaveMatchAction } from '@/actions/faltauno';
import type {
  MatchBooking,
  Posicion,
  PublicUserProfile,
} from '@/types/faltauno';

interface JoinMatchModalProps {
  match: MatchBooking | null;
  currentUser: PublicUserProfile | null;
  onClose: () => void;
  onRequireAuth: () => void;
  onOpenTactical: (match: MatchBooking) => void;
}

export default function JoinMatchModal({
  match,
  currentUser,
  onClose,
  onRequireAuth,
  onOpenTactical,
}: JoinMatchModalProps) {
  const router = useRouter();
  const [posicion, setPosicion] = useState<Posicion>(
    currentUser?.posicion || 'Cualquiera'
  );
  const [invitadosCount, setInvitadosCount] = useState(0);
  const [invitadosDetalle, setInvitadosDetalle] = useState('');
  const [loading, setLoading] = useState(false);

  if (!match) return null;

  const libres = Math.max(0, match.cupoTotal - match.cupoOcupado);
  const maxAmigos = Math.min(5, Math.max(0, libres - 1));
  const isJoined = Boolean(
    currentUser && match.participants.some((p) => p.userId === currentUser.id)
  );
  const isOrganizer = Boolean(
    currentUser && match.organizadorId === currentUser.id
  );

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    if (!match) return;
    if (!currentUser) {
      onClose();
      onRequireAuth();
      return;
    }

    setLoading(true);
    try {
      const res = await joinMatchAction({
        matchId: match.id,
        posicion,
        invitadosCount,
        invitadosDetalle,
      });
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success(
          invitadosCount > 0
            ? `¡Anotado vos + ${invitadosCount} amigo(s)! Se actualizó la reserva de la cancha.`
            : '¡Te sumaste al partido! Tu cupo quedó reservado.'
        );
        router.refresh();
        onClose();
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleLeave() {
    if (!match) return;
    setLoading(true);
    try {
      const res = await leaveMatchAction(match.id);
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.info('Te bajaste del partido y se liberó tu cupo.');
        router.refresh();
        onClose();
      }
    } finally {
      setLoading(false);
    }
  }

  const waMessage = encodeURIComponent(
    `¡Hola ${match.organizadorNombre}! Vi el partido ${match.modalidad} en ${match.venueNombre} (${match.fecha} ${match.horaInicio}hs) por Falta Uno.`
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-lg bg-[#0b130f] border border-emerald-900/60 rounded-2xl shadow-2xl overflow-hidden my-auto fade-in">
        <div className="px-6 py-4 border-b border-zinc-800/80 flex items-center justify-between bg-pitch-950/60">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              {match.modalidad} • {match.nivel} • {match.fecha} {match.horaInicio}hs
            </span>
            <h3 className="text-base font-extrabold text-white">
              {match.venueNombre}
            </h3>
            <p className="text-xs text-zinc-400">
              {match.courtNombre} • {match.barrio}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Estado de reserva / cupos */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-400 font-medium">
                Progreso de la reserva de cancha
              </span>
              <span className="font-extrabold text-emerald-400">
                {match.cupoOcupado} / {match.cupoTotal} jugadores
              </span>
            </div>
            <div className="w-full h-2.5 bg-zinc-900 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-emerald-300 rounded-full transition-all"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((match.cupoOcupado / match.cupoTotal) * 100)
                  )}%`,
                }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
              <span className="text-zinc-300">
                {match.esBonificado ? (
                  <strong className="text-emerald-400">
                    Sin cargo / Invitación
                  </strong>
                ) : (
                  <>
                    Paga cada jugador:{' '}
                    <strong className="text-white">
                      ${match.precioPorJugador.toLocaleString('es-AR')}
                    </strong>
                  </>
                )}
              </span>
              {match.aliasPago && (
                <span className="text-zinc-400">
                  Alias: <strong className="text-emerald-300">{match.aliasPago}</strong>
                </span>
              )}
            </div>
          </div>

          {/* Lista de inscriptos */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-emerald-400" />
              Inscriptos en este turno ({match.cupoOcupado})
            </h4>
            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
              {match.participants.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-2 bg-zinc-900/70 border border-zinc-800/80 rounded-xl px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-bold text-white">
                      {p.nombre}{' '}
                      {p.invitadosCount > 0 && (
                        <span className="text-emerald-400">
                          +{p.invitadosCount} amigo(s)
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      {p.posicion}
                      {p.invitadosDetalle ? ` • ${p.invitadosDetalle}` : ''}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      p.estadoPago === 'pagado' || p.estadoPago === 'bonificado'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : p.estadoPago === 'senado'
                        ? 'bg-sky-500/20 text-sky-300'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {p.estadoPago}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Formulario para anotarse o bajarse */}
          {isJoined ? (
            <div className="bg-emerald-950/40 border border-emerald-700/50 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-emerald-300 text-sm font-bold">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                ¡Ya tenés lugar reservado en este partido!
              </div>
              {!isOrganizer && match.estado !== 'jugado' && (
                <button
                  type="button"
                  onClick={handleLeave}
                  disabled={loading}
                  className="px-3.5 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 text-red-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <UserMinus className="w-4 h-4" /> Bajarme
                </button>
              )}
            </div>
          ) : libres > 0 && match.estado === 'abierto' ? (
            <form onSubmit={handleJoin} className="space-y-3 pt-2 border-t border-zinc-800">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Tu posición
                  </label>
                  <select
                    value={posicion}
                    onChange={(e) => setPosicion(e.target.value as Posicion)}
                    className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  >
                    <option value="Arquero">Arquero</option>
                    <option value="Defensor">Defensor</option>
                    <option value="Mediocampista">Mediocampista</option>
                    <option value="Delantero">Delantero</option>
                    <option value="Cualquiera">Indistinto</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    ¿Te sumás con amigos? (máx. +{maxAmigos})
                  </label>
                  <select
                    value={invitadosCount}
                    onChange={(e) => setInvitadosCount(Number(e.target.value))}
                    className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  >
                    <option value={0}>Solo yo (1 lugar)</option>
                    {Array.from({ length: maxAmigos }, (_, i) => i + 1).map(
                      (n) => (
                        <option key={n} value={n}>
                          Yo + {n} amigo{n > 1 ? 's' : ''} ({n + 1} lugares)
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              {invitadosCount > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Nombres / posiciones de tus amigos
                  </label>
                  <input
                    type="text"
                    value={invitadosDetalle}
                    onChange={(e) => setInvitadosDetalle(e.target.value)}
                    placeholder="Ej: Santi (Defensor), Mati (Arquero)"
                    className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-pitch-950 font-extrabold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <UserPlus className="w-4 h-4" />
                )}
                {currentUser
                  ? invitadosCount > 0
                    ? `Reservar ${invitadosCount + 1} lugares ahora`
                    : 'Confirmar mi lugar en el turno'
                  : 'Ingresar para reservar mi lugar'}
              </button>
            </form>
          ) : (
            <div className="bg-zinc-900/70 border border-zinc-800 rounded-xl p-3 text-center text-xs text-zinc-400">
              Este partido ya tiene el cupo completo o finalizado.
            </div>
          )}

          {/* Pizarra táctica / Armar equipos */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenTactical(match);
            }}
            className="w-full py-2.5 rounded-xl bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-600/50 text-emerald-200 text-xs font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LayoutGrid className="w-4 h-4 text-emerald-400" />
            Abrir Pizarra Táctica • Armar equipos parejos
          </button>

          {/* Coordinación por WhatsApp */}
          <a
            href={`https://wa.me/${match.organizadorWhatsapp}?text=${waMessage}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-emerald-800/50 text-emerald-300 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            Coordinar por WhatsApp con {match.organizadorNombre}
          </a>
        </div>
      </div>
    </div>
  );
}
