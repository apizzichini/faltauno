'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  CheckCircle2,
  Clock,
  Loader2,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { submitPlayerRatingAction } from '@/actions/faltauno';
import type {
  MatchBooking,
  PlayerRating,
  PublicUserProfile,
} from '@/types/faltauno';

interface CalificarViewProps {
  matches: MatchBooking[];
  ratings: PlayerRating[];
  currentUser: PublicUserProfile | null;
  onRequireAuth: () => void;
}

interface PendingTarget {
  key: string;
  matchId: string;
  matchResumen: string;
  fecha: string;
  userId: string;
  nombre: string;
  apodo: string;
  posicion: string;
}

export default function CalificarView({
  matches,
  ratings,
  currentUser,
  onRequireAuth,
}: CalificarViewProps) {
  const router = useRouter();
  const [scores, setScores] = useState<
    Record<
      string,
      { nivel: number; puntualidad: number; conducta: number; comentario: string }
    >
  >({});
  const [submittingKey, setSubmittingKey] = useState<string | null>(null);

  const pendingTargets = useMemo<PendingTarget[]>(() => {
    if (!currentUser) return [];
    const list: PendingTarget[] = [];
    const playedMatches = matches.filter(
      (m) =>
        m.estado === 'jugado' &&
        m.participants.some((p) => p.userId === currentUser.id)
    );

    for (const m of playedMatches) {
      for (const p of m.participants) {
        if (p.userId === currentUser.id) continue;
        const already = ratings.some(
          (r) =>
            r.matchId === m.id &&
            r.evaluadorId === currentUser.id &&
            r.evaluadoId === p.userId
        );
        if (!already) {
          list.push({
            key: `${m.id}:${p.userId}`,
            matchId: m.id,
            matchResumen: `${m.modalidad} en ${m.venueNombre}`,
            fecha: m.fecha,
            userId: p.userId,
            nombre: p.nombre,
            apodo: p.apodo,
            posicion: p.posicion,
          });
        }
      }
    }
    return list;
  }, [matches, ratings, currentUser]);

  function getScore(key: string) {
    return (
      scores[key] || {
        nivel: 5,
        puntualidad: 5,
        conducta: 5,
        comentario: '',
      }
    );
  }

  function updateScore(
    key: string,
    patch: Partial<{
      nivel: number;
      puntualidad: number;
      conducta: number;
      comentario: string;
    }>
  ) {
    setScores((prev) => ({
      ...prev,
      [key]: { ...getScore(key), ...patch },
    }));
  }

  async function handleSubmit(target: PendingTarget) {
    const val = getScore(target.key);
    setSubmittingKey(target.key);
    try {
      const res = await submitPlayerRatingAction({
        matchId: target.matchId,
        matchResumen: target.matchResumen,
        evaluadoId: target.userId,
        evaluadoNombre: target.nombre,
        nivelReal: val.nivel,
        puntualidad: val.puntualidad,
        conducta: val.conducta,
        comentario: val.comentario,
      });
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success(
          `¡Calificaste a ${target.nombre}! Su promedio se actualizó en Jugadores.`
        );
        router.refresh();
      }
    } finally {
      setSubmittingKey(null);
    }
  }

  const mySubmittedRatings = useMemo(
    () =>
      currentUser
        ? ratings.filter((r) => r.evaluadorId === currentUser.id)
        : [],
    [ratings, currentUser]
  );

  function StarRow({
    label,
    value,
    onChange,
    colorClass,
    icon,
  }: {
    label: string;
    value: number;
    onChange: (n: number) => void;
    colorClass: string;
    icon: React.ReactNode;
  }) {
    return (
      <div className="flex items-center justify-between gap-2 bg-zinc-950 border border-zinc-800/80 rounded-xl px-3 py-2">
        <span className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
          {icon}
          {label}
        </span>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => onChange(n)}
              className={`star-btn cursor-pointer p-0.5 ${
                n <= value ? colorClass : 'text-zinc-700'
              }`}
            >
              <Star
                className={`w-4 h-4 ${n <= value ? 'fill-current' : ''}`}
              />
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <section className="fade-in space-y-6">
      <div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Calificaciones post-partido
        </h2>
        <p className="text-zinc-400 text-sm sm:text-base mt-1">
          Puntuá el Nivel Real, la puntualidad y el Fair Play de quienes jugaron
          con vos. Así mantenemos partidos parejos y con buena onda.
        </p>
      </div>

      {!currentUser ? (
        <div className="bg-zinc-900/75 border border-zinc-800 rounded-2xl p-8 text-center space-y-3">
          <p className="text-sm text-zinc-300">
            Iniciá sesión para ver tus compañeros pendientes de calificar.
          </p>
          <button
            onClick={onRequireAuth}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-pitch-950 font-extrabold text-sm cursor-pointer"
          >
            Ingresar a mi cuenta
          </button>
        </div>
      ) : pendingTargets.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pendingTargets.map((t) => {
            const val = getScore(t.key);
            const busy = submittingKey === t.key;
            return (
              <div
                key={t.key}
                className="bg-zinc-900/75 border border-emerald-900/50 rounded-2xl p-5 space-y-4 shadow-xl"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">
                      Pendiente • {t.matchResumen} ({t.fecha})
                    </span>
                    <h3 className="text-base font-extrabold text-white mt-0.5">
                      {t.nombre}{' '}
                      <span className="text-xs font-medium text-emerald-400">
                        &ldquo;{t.apodo}&rdquo;
                      </span>
                    </h3>
                    <p className="text-xs text-zinc-400">
                      Jugó como {t.posicion}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <StarRow
                    label="Nivel Real"
                    value={val.nivel}
                    onChange={(n) => updateScore(t.key, { nivel: n })}
                    colorClass="text-amber-400"
                    icon={<Star className="w-3.5 h-3.5 text-amber-400" />}
                  />
                  <StarRow
                    label="Puntualidad"
                    value={val.puntualidad}
                    onChange={(n) => updateScore(t.key, { puntualidad: n })}
                    colorClass="text-emerald-400"
                    icon={<Clock className="w-3.5 h-3.5 text-emerald-400" />}
                  />
                  <StarRow
                    label="Conducta / Fair Play"
                    value={val.conducta}
                    onChange={(n) => updateScore(t.key, { conducta: n })}
                    colorClass="text-sky-400"
                    icon={<ShieldCheck className="w-3.5 h-3.5 text-sky-400" />}
                  />
                </div>

                <input
                  type="text"
                  value={val.comentario}
                  onChange={(e) =>
                    updateScore(t.key, { comentario: e.target.value })
                  }
                  placeholder="Comentario breve (opcional): ej. Gran arquero, muy puntual"
                  className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs text-white outline-none"
                />

                <button
                  onClick={() => handleSubmit(t)}
                  disabled={busy}
                  className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-pitch-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {busy ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  Enviar calificación
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-zinc-900/50 border border-dashed border-zinc-800 rounded-2xl p-10 text-center space-y-2">
          <div className="text-3xl">🏆</div>
          <h3 className="text-base font-bold text-white">
            ¡Estás al día con tus calificaciones!
          </h3>
          <p className="text-xs text-zinc-400 max-w-md mx-auto">
            Cuando finalice un partido (o cuando el organizador lo marque como
            &quot;Jugado&quot; desde Mi Perfil), te aparecerán acá tus
            compañeros para puntuarlos.
          </p>
        </div>
      )}

      {/* Historial de calificaciones enviadas */}
      {mySubmittedRatings.length > 0 && (
        <div className="space-y-3 pt-4 border-t border-zinc-800/80">
          <h3 className="text-sm font-extrabold text-zinc-300 uppercase tracking-wider">
            Calificaciones que ya enviaste ({mySubmittedRatings.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {mySubmittedRatings.map((r) => (
              <div
                key={r.id}
                className="bg-zinc-950/90 border border-zinc-800 rounded-xl p-4 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <strong className="text-white text-sm">
                    {r.evaluadoNombre}
                  </strong>
                  <span className="text-zinc-500">{r.createdAt}</span>
                </div>
                <p className="text-zinc-400">{r.matchResumen}</p>
                <div className="flex gap-3 pt-1 font-bold">
                  <span className="text-amber-400">Nivel: {r.nivelReal}★</span>
                  <span className="text-emerald-400">
                    Punt.: {r.puntualidad}★
                  </span>
                  <span className="text-sky-400">Fair Play: {r.conducta}★</span>
                </div>
                {r.comentario && (
                  <p className="text-zinc-400 italic">&ldquo;{r.comentario}&rdquo;</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
