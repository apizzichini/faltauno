'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  Award,
  CheckCircle2,
  Crown,
  Flame,
  Gift,
  Loader2,
  Medal,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import {
  saveMatchResultAction,
  submitProdePredictionAction,
} from '@/actions/faltauno';
import {
  ZONAS_OESTE,
  type MatchBooking,
  type MatchResult,
  type ProdePrediction,
  type PublicUserProfile,
} from '@/types/faltauno';

interface ProdeRankingViewProps {
  users: PublicUserProfile[];
  matches: MatchBooking[];
  prode: ProdePrediction[];
  resultados: MatchResult[];
  currentUser: PublicUserProfile | null;
  onRequireAuth: () => void;
}

interface RankingRow {
  user: PublicUserProfile;
  totalPoints: number;
  prodePoints: number;
  prodeAcertados: number;
  prodeJugados: number;
  wins: number;
  losses: number;
  draws: number;
  mvps: number;
  badges: { label: string; color: string; icon: string }[];
}

export default function ProdeRankingView({
  users,
  matches,
  prode,
  resultados,
  currentUser,
  onRequireAuth,
}: ProdeRankingViewProps) {
  const router = useRouter();
  const [subTab, setSubTab] = useState<'prode' | 'ranking'>('prode');
  const [barrioFilter, setBarrioFilter] = useState('Todos');

  // Estado de formularios de Prode por partido
  const [drafts, setDrafts] = useState<
    Record<string, { claro: number; oscuro: number; mvp: string }>
  >({});
  const [savingMatchId, setSavingMatchId] = useState<string | null>(null);

  // Modal cargar resultado oficial (Sistema "Todos Ganan")
  const [resultModalMatch, setResultModalMatch] = useState<MatchBooking | null>(
    null
  );
  const [resClaro, setResClaro] = useState(5);
  const [resOscuro, setResOscuro] = useState(4);
  const [resMvp, setResMvp] = useState('');
  const [resPremio, setResPremio] = useState(
    'Ganador: +20 pts y bebida en bufet • Perdedor: +8 pts Garra + revancha'
  );
  const [equipoClaroIds, setEquipoClaroIds] = useState<string[]>([]);
  const [equipoOscuroIds, setEquipoOscuroIds] = useState<string[]>([]);
  const [savingResult, setSavingResult] = useState(false);

  // Cálculo del Ranking Mensual (Puntos Prode + Ganador + Perdedor "Todos Ganan" + Fair Play)
  const rankingRows = useMemo<RankingRow[]>(() => {
    const rows: RankingRow[] = users.map((u) => {
      const userProde = prode.filter((p) => p.userId === u.id);
      const prodePoints = userProde.reduce((acc, p) => acc + p.puntosGanados, 0);
      const prodeAcertados = userProde.filter(
        (p) => p.evaluado && p.puntosGanados >= 15
      ).length;

      let wins = 0;
      let losses = 0;
      let draws = 0;
      let matchPoints = 0;
      let mvps = 0;

      for (const r of resultados) {
        const inClaro = r.equipoClaroIds.includes(u.id);
        const inOscuro = r.equipoOscuroIds.includes(u.id);

        if (
          r.mvpNombre &&
          r.mvpNombre.trim().toLowerCase() === u.nombre.trim().toLowerCase()
        ) {
          mvps += 1;
          matchPoints += 10; // MVP suma incluso en el equipo perdedor
        }

        if (inClaro || inOscuro) {
          if (r.ganador === 'empate') {
            draws += 1;
            matchPoints += 12; // Empate
          } else if (
            (inClaro && r.ganador === 'claro') ||
            (inOscuro && r.ganador === 'oscuro')
          ) {
            wins += 1;
            matchPoints += 20; // Equipo ganador
          } else {
            losses += 1;
            matchPoints += 8; // Equipo perdedor ("Garra / Tercer Tiempo")
          }
        }
      }

      const fairPlayBonus =
        u.ratingConducta >= 4.8 ? 15 : u.ratingConducta >= 4.5 ? 8 : 0;
      const totalPoints = prodePoints + matchPoints + fairPlayBonus;

      const badges: { label: string; color: string; icon: string }[] = [];
      if (prodePoints >= 30 || prodeAcertados >= 1) {
        badges.push({
          label: 'Oráculo',
          color: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
          icon: '🔮',
        });
      }
      if (wins >= 1 && losses === 0) {
        badges.push({
          label: 'Invicto',
          color: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
          icon: '🔥',
        });
      }
      if (losses >= 1) {
        badges.push({
          label: 'Garra',
          color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
          icon: '💪',
        });
      }
      if (u.ratingPuntualidad >= 4.9) {
        badges.push({
          label: 'Reloj Suizo',
          color: 'bg-teal-500/20 text-teal-300 border-teal-500/40',
          icon: '⏱️',
        });
      }
      if (u.ratingConducta >= 4.9) {
        badges.push({
          label: 'Fair Play',
          color: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
          icon: '🤝',
        });
      }
      if (u.posicion === 'Arquero' && u.ratingNivel >= 4.5) {
        badges.push({
          label: 'Muralla',
          color: 'bg-zinc-700/60 text-zinc-200 border-zinc-500/40',
          icon: '🧱',
        });
      }

      return {
        user: u,
        totalPoints,
        prodePoints,
        prodeAcertados,
        prodeJugados: userProde.length,
        wins,
        losses,
        draws,
        mvps,
        badges,
      };
    });

    return rows
      .filter((r) => barrioFilter === 'Todos' || r.user.barrio === barrioFilter)
      .sort((a, b) => b.totalPoints - a.totalPoints);
  }, [users, prode, resultados, barrioFilter]);

  const top3 = rankingRows.slice(0, 3);

  function getDraft(matchId: string, existing?: ProdePrediction) {
    return (
      drafts[matchId] || {
        claro: existing?.golesClaro ?? 5,
        oscuro: existing?.golesOscuro ?? 4,
        mvp: existing?.mvpNombre ?? '',
      }
    );
  }

  function updateDraft(
    matchId: string,
    existing: ProdePrediction | undefined,
    patch: Partial<{ claro: number; oscuro: number; mvp: string }>
  ) {
    const base = getDraft(matchId, existing);
    setDrafts((prev) => ({
      ...prev,
      [matchId]: { ...base, ...patch },
    }));
  }

  async function handleSavePrediction(
    match: MatchBooking,
    existing?: ProdePrediction
  ) {
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    const d = getDraft(match.id, existing);
    setSavingMatchId(match.id);
    try {
      const res = await submitProdePredictionAction({
        matchId: match.id,
        golesClaro: d.claro,
        golesOscuro: d.oscuro,
        mvpNombre: d.mvp,
      });
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success(
          `¡Pronóstico guardado (${d.claro} - ${d.oscuro})! Ganás +5 pts solo por participar.`
        );
        router.refresh();
      }
    } finally {
      setSavingMatchId(null);
    }
  }

  function openResultModal(match: MatchBooking) {
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    const existing = resultados.find((r) => r.matchId === match.id);
    const half = Math.ceil(match.participants.length / 2);
    setResClaro(existing?.golesClaro ?? 5);
    setResOscuro(existing?.golesOscuro ?? 4);
    setResMvp(existing?.mvpNombre ?? match.participants[0]?.nombre ?? '');
    setResPremio(
      existing?.premioExtra ??
        'Ganador: +20 pts y bebida en bufet • Perdedor: +8 pts Garra + revancha'
    );
    setEquipoClaroIds(
      existing?.equipoClaroIds.length
        ? existing.equipoClaroIds
        : match.participants.slice(0, half).map((p) => p.userId)
    );
    setEquipoOscuroIds(
      existing?.equipoOscuroIds.length
        ? existing.equipoOscuroIds
        : match.participants.slice(half).map((p) => p.userId)
    );
    setResultModalMatch(match);
  }

  function toggleTeamMember(team: 'claro' | 'oscuro', userId: string) {
    if (team === 'claro') {
      setEquipoOscuroIds((prev) => prev.filter((id) => id !== userId));
      setEquipoClaroIds((prev) =>
        prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
      );
    } else {
      setEquipoClaroIds((prev) => prev.filter((id) => id !== userId));
      setEquipoOscuroIds((prev) =>
        prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
      );
    }
  }

  async function handleSaveResult(e: React.FormEvent) {
    e.preventDefault();
    if (!resultModalMatch) return;
    setSavingResult(true);
    try {
      const res = await saveMatchResultAction({
        matchId: resultModalMatch.id,
        golesClaro: resClaro,
        golesOscuro: resOscuro,
        mvpNombre: resMvp,
        premioExtra: resPremio,
        equipoClaroIds,
        equipoOscuroIds,
      });
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success(
          '¡Resultado registrado! Se repartieron los puntos de Prode y de ambos equipos.'
        );
        setResultModalMatch(null);
        router.refresh();
      }
    } finally {
      setSavingResult(false);
    }
  }

  const orderedMatches = useMemo(
    () =>
      [...matches]
        .filter((m) => m.estado !== 'cancelado')
        .sort((a, b) => (a.estado === 'jugado' ? 1 : -1) - (b.estado === 'jugado' ? 1 : -1)),
    [matches]
  );

  return (
    <section className="fade-in space-y-6">
      {/* HERO BANNER PRODE & RANKING */}
      <div className="relative overflow-hidden rounded-3xl border border-amber-500/30 hero-glow p-6 sm:p-8 shadow-2xl">
        <div className="absolute inset-0 pitch-grid-bg opacity-45 pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs font-black uppercase tracking-wider">
              <Trophy className="w-3.5 h-3.5" />
              Sistema &ldquo;Todos Ganan&rdquo; • Zona Oeste
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              Prode del Partido &amp;{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-emerald-300 to-teal-300">
                Ranking Mensual
              </span>
            </h2>
            <p className="text-zinc-300 text-xs sm:text-sm leading-relaxed">
              Acertá resultados y MVP antes del pitazo inicial. Acá{' '}
              <strong className="text-white">
                gana el ganador, suma el perdedor y todos compiten por premios
              </strong>{' '}
              en los complejos (sin apuestas de dinero real).
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 shrink-0 text-xs">
            <div className="bg-black/40 border border-emerald-500/30 rounded-2xl p-3">
              <p className="font-black text-emerald-300 flex items-center gap-1">
                <Crown className="w-3.5 h-3.5" /> Ganador
              </p>
              <p className="text-zinc-300 mt-1">+20 pts + racha 🔥</p>
              <p className="text-[10px] text-zinc-500">Beneficio en bufet</p>
            </div>
            <div className="bg-black/40 border border-sky-500/30 rounded-2xl p-3">
              <p className="font-black text-sky-300 flex items-center gap-1">
                <Gift className="w-3.5 h-3.5" /> Perdedor
              </p>
              <p className="text-zinc-300 mt-1">+8 pts Garra 💪</p>
              <p className="text-[10px] text-zinc-500">Revancha prioritaria</p>
            </div>
            <div className="bg-black/40 border border-purple-500/30 rounded-2xl p-3">
              <p className="font-black text-purple-300 flex items-center gap-1">
                <Target className="w-3.5 h-3.5" /> Prode exacto
              </p>
              <p className="text-zinc-300 mt-1">+30 pts (+15 MVP)</p>
              <p className="text-[10px] text-zinc-500">+10 pts si acertás ganador</p>
            </div>
            <div className="bg-black/40 border border-amber-500/30 rounded-2xl p-3">
              <p className="font-black text-amber-300 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> Participar
              </p>
              <p className="text-zinc-300 mt-1">+5 pts siempre</p>
              <p className="text-[10px] text-zinc-500">MVP suma +10 pts</p>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-navegación Prode / Ranking */}
      <div className="inline-flex bg-zinc-900/90 p-1 rounded-2xl border border-zinc-800">
        <button
          onClick={() => setSubTab('prode')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-2 transition-all cursor-pointer ${
            subTab === 'prode'
              ? 'bg-emerald-500 text-pitch-950 shadow'
              : 'text-zinc-300 hover:text-white'
          }`}
        >
          <Target className="w-4 h-4" />
          Prode del Partido ({orderedMatches.length})
        </button>
        <button
          onClick={() => setSubTab('ranking')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-2 transition-all cursor-pointer ${
            subTab === 'ranking'
              ? 'bg-amber-400 text-pitch-950 shadow'
              : 'text-zinc-300 hover:text-white'
          }`}
        >
          <Trophy className="w-4 h-4" />
          Ranking &amp; Podio ({rankingRows.length})
        </button>
      </div>

      {/* ============================================ */}
      {/* SUB-VISTA 1: PRODE DEL PARTIDO               */}
      {/* ============================================ */}
      {subTab === 'prode' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {orderedMatches.map((m) => {
            const official = resultados.find((r) => r.matchId === m.id);
            const myPred = currentUser
              ? prode.find(
                  (p) => p.matchId === m.id && p.userId === currentUser.id
                )
              : undefined;
            const matchPreds = prode.filter((p) => p.matchId === m.id);
            const draft = getDraft(m.id, myPred);
            const isSaving = savingMatchId === m.id;
            const canRecordResult = Boolean(
              currentUser &&
                (m.organizadorId === currentUser.id ||
                  currentUser.rol === 'complejo' ||
                  currentUser.rol === 'admin')
            );

            return (
              <div
                key={m.id}
                className={`bg-zinc-900/80 border rounded-2xl p-5 space-y-4 shadow-xl ${
                  official ? 'border-emerald-700/50' : 'border-zinc-800/90'
                }`}
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-300 text-[11px] font-extrabold">
                        {m.modalidad}
                      </span>
                      <span className="text-[11px] font-semibold text-zinc-400">
                        {m.fecha} • {m.horaInicio}hs
                      </span>
                      {official ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-black uppercase">
                          Resultado Oficial
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-300 text-[10px] font-black uppercase">
                          Prode Abierto
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-extrabold text-white mt-1">
                      {m.venueNombre}
                    </h3>
                    <p className="text-xs text-zinc-400">{m.barrio}</p>
                  </div>
                  <span className="text-xs font-bold text-zinc-400 bg-zinc-950 border border-zinc-800 px-2.5 py-1 rounded-xl shrink-0">
                    {matchPreds.length} votos
                  </span>
                </div>

                {/* Marcador oficial o selector de pronóstico */}
                {official ? (
                  <div className="bg-zinc-950 border border-emerald-800/60 rounded-2xl p-4 space-y-3">
                    <div className="grid grid-cols-3 items-center text-center">
                      <div>
                        <p className="text-[11px] font-bold text-zinc-400 uppercase">
                          Equipo Claro
                        </p>
                        <p className="text-3xl font-black text-white mt-0.5">
                          {official.golesClaro}
                        </p>
                      </div>
                      <div className="text-xs font-black text-emerald-400">
                        FINAL
                      </div>
                      <div>
                        <p className="text-[11px] font-bold text-zinc-400 uppercase">
                          Equipo Oscuro
                        </p>
                        <p className="text-3xl font-black text-white mt-0.5">
                          {official.golesOscuro}
                        </p>
                      </div>
                    </div>

                    <div className="text-xs text-center space-y-1 pt-2 border-t border-zinc-800/80">
                      <p className="text-amber-300 font-bold">
                        ⭐ Figura / MVP: {official.mvpNombre || 'Por definir'}
                      </p>
                      {official.premioExtra && (
                        <p className="text-zinc-400 text-[11px]">
                          {official.premioExtra}
                        </p>
                      )}
                      {myPred && (
                        <p className="text-emerald-300 font-extrabold pt-1">
                          Tu prode ({myPred.golesClaro}-{myPred.golesOscuro})
                          sumó +{myPred.puntosGanados} pts
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3">
                    <div className="grid grid-cols-3 items-center gap-2 text-center">
                      <div>
                        <label className="block text-[11px] font-bold text-zinc-300 mb-1">
                          Eq. Claro
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={30}
                          value={draft.claro}
                          onChange={(e) =>
                            updateDraft(m.id, myPred, {
                              claro: Number(e.target.value) || 0,
                            })
                          }
                          className="w-16 mx-auto bg-zinc-900 border border-zinc-700 focus:border-emerald-500 rounded-xl py-2 text-center text-lg font-black text-white outline-none"
                        />
                      </div>
                      <div className="text-xs font-black text-zinc-500 pt-4">
                        VS
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-zinc-300 mb-1">
                          Eq. Oscuro
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={30}
                          value={draft.oscuro}
                          onChange={(e) =>
                            updateDraft(m.id, myPred, {
                              oscuro: Number(e.target.value) || 0,
                            })
                          }
                          className="w-16 mx-auto bg-zinc-900 border border-zinc-700 focus:border-emerald-500 rounded-xl py-2 text-center text-lg font-black text-white outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                        ¿Quién será la figura / goleador? (+15 pts)
                      </label>
                      <select
                        value={draft.mvp}
                        onChange={(e) =>
                          updateDraft(m.id, myPred, { mvp: e.target.value })
                        }
                        className="w-full bg-zinc-900 border border-zinc-700 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white outline-none"
                      >
                        <option value="">Elegir jugador (opcional)</option>
                        {m.participants.map((p) => (
                          <option key={p.id} value={p.nombre}>
                            {p.nombre} ({p.posicion})
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      onClick={() => handleSavePrediction(m, myPred)}
                      disabled={isSaving}
                      className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-pitch-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-all"
                    >
                      {isSaving ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" />
                      )}
                      {myPred
                        ? `Actualizar mi prode (${myPred.golesClaro}-${myPred.golesOscuro})`
                        : 'Guardar pronóstico (+5 pts por jugar)'}
                    </button>
                  </div>
                )}

                {/* Pronósticos de otros usuarios */}
                {matchPreds.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[10px] uppercase font-bold tracking-wider text-zinc-500">
                      Pronósticos cargados
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {matchPreds.map((p) => (
                        <span
                          key={p.id}
                          className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-300"
                        >
                          <strong className="text-white">{p.userApodo}:</strong>{' '}
                          {p.golesClaro}-{p.golesOscuro}
                          {p.evaluado && (
                            <span className="text-emerald-400 font-bold ml-1">
                              +{p.puntosGanados}
                            </span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Botón para cargar resultado (Organizador / Estadio) */}
                {canRecordResult && (
                  <button
                    onClick={() => openResultModal(m)}
                    className="w-full py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-amber-500/30 text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Award className="w-3.5 h-3.5" />
                    {official
                      ? 'Editar resultado oficial y puntos'
                      : 'Cargar resultado final y repartir puntos'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* ============================================ */
        /* SUB-VISTA 2: RANKING MENSUAL & PODIO         */
        /* ============================================ */
        <div className="space-y-6">
          {/* Filtro por barrio */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-zinc-400">
              Los puntos combinan <strong className="text-white">Prode</strong>{' '}
              + <strong className="text-emerald-300">Victoria (+20)</strong> +{' '}
              <strong className="text-sky-300">Garra/Derrota (+8)</strong> +{' '}
              <strong className="text-amber-300">MVP (+10)</strong> +{' '}
              <strong className="text-white">Fair Play</strong>.
            </p>
            <select
              value={barrioFilter}
              onChange={(e) => setBarrioFilter(e.target.value)}
              className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs sm:text-sm text-zinc-200 outline-none cursor-pointer"
            >
              <option value="Todos">Todo Zona Oeste</option>
              {ZONAS_OESTE.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
          </div>

          {/* Podio Top 3 */}
          {top3.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {top3.map((entry, idx) => {
                const medalStyles = [
                  'border-amber-400/60 bg-gradient-to-b from-amber-500/15 to-zinc-900/90',
                  'border-zinc-400/50 bg-gradient-to-b from-zinc-400/10 to-zinc-900/90',
                  'border-orange-500/45 bg-gradient-to-b from-orange-500/10 to-zinc-900/90',
                ][idx];
                const medalLabel = ['🥇 #1 Líder', '🥈 #2 Sublíder', '🥉 #3 Podio'][
                  idx
                ];

                return (
                  <div
                    key={entry.user.id}
                    className={`rounded-2xl border p-5 space-y-3 shadow-xl ${medalStyles}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black uppercase tracking-wider text-white">
                        {medalLabel}
                      </span>
                      <span className="text-2xl font-black text-emerald-300">
                        {entry.totalPoints}{' '}
                        <span className="text-xs font-bold text-zinc-400">
                          pts
                        </span>
                      </span>
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-white">
                        {entry.user.nombre}
                      </h3>
                      <p className="text-xs text-zinc-400">
                        {entry.user.posicion} • {entry.user.barrio}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {entry.badges.slice(0, 3).map((b) => (
                        <span
                          key={b.label}
                          className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${b.color}`}
                        >
                          {b.icon} {b.label}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Tabla completa */}
          <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-zinc-950/90 text-[11px] uppercase tracking-wider text-zinc-400 border-b border-zinc-800">
                  <tr>
                    <th className="px-4 py-3 font-bold">#</th>
                    <th className="px-4 py-3 font-bold">Jugador</th>
                    <th className="px-4 py-3 font-bold text-center">Prode</th>
                    <th className="px-4 py-3 font-bold text-center">G / E / P</th>
                    <th className="px-4 py-3 font-bold text-center">Fair Play</th>
                    <th className="px-4 py-3 font-bold">Insignias</th>
                    <th className="px-4 py-3 font-bold text-right">Puntos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {rankingRows.map((row, idx) => (
                    <tr
                      key={row.user.id}
                      className={`hover:bg-zinc-800/40 transition-colors ${
                        currentUser?.id === row.user.id
                          ? 'bg-emerald-950/35'
                          : ''
                      }`}
                    >
                      <td className="px-4 py-3 font-black text-zinc-300">
                        {idx === 0 ? (
                          <Medal className="w-4 h-4 text-amber-400" />
                        ) : (
                          idx + 1
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-white">
                          {row.user.nombre}
                          {currentUser?.id === row.user.id && (
                            <span className="ml-1.5 text-[10px] text-emerald-400 font-black">
                              (Vos)
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-zinc-400">
                          {row.user.posicion} • {row.user.barrio}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="font-bold text-purple-300">
                          +{row.prodePoints}
                        </span>
                        <span className="block text-[10px] text-zinc-500">
                          {row.prodeAcertados}/{row.prodeJugados} acert.
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center font-semibold text-zinc-200">
                        <span className="text-emerald-400">{row.wins}</span> /{' '}
                        <span className="text-zinc-400">{row.draws}</span> /{' '}
                        <span className="text-sky-400">{row.losses}</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="inline-flex items-center gap-1 text-sky-300 font-bold">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          {row.user.ratingConducta.toFixed(1)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {row.badges.map((b) => (
                            <span
                              key={b.label}
                              className={`px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap ${b.color}`}
                            >
                              {b.icon} {b.label}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="text-base font-black text-emerald-300 flex items-center justify-end gap-1">
                          {idx === 0 && <Flame className="w-3.5 h-3.5 text-amber-400" />}
                          {row.totalPoints}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Premio Mensual */}
          <div className="bg-emerald-950/35 border border-emerald-700/40 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h4 className="text-sm sm:text-base font-extrabold text-emerald-300 flex items-center gap-2">
                <Gift className="w-4 h-4" /> Premio del Mes en Complejos Adheridos
              </h4>
              <p className="text-xs text-zinc-300 leading-relaxed">
                El <strong>#1 del Ranking</strong> en cada barrio gana un{' '}
                <strong>50% OFF en su próxima reserva</strong> y la insignia
                exclusiva de Campeón. El mejor <strong>Oráculo del Prode</strong>{' '}
                y el equipo con más <strong>Garra</strong> también suman
                bebidas bonificadas en el bufet.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CARGAR RESULTADO OFICIAL */}
      {resultModalMatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-[#0b130f] border border-amber-500/40 rounded-2xl shadow-2xl overflow-hidden my-auto fade-in">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-pitch-950/60">
              <div>
                <h3 className="text-base font-extrabold text-white">
                  Cargar Resultado Oficial y Repartir Puntos
                </h3>
                <p className="text-xs text-zinc-400">
                  {resultModalMatch.venueNombre} • {resultModalMatch.fecha}
                </p>
              </div>
              <button
                onClick={() => setResultModalMatch(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveResult}
              className="p-6 space-y-4 max-h-[78vh] overflow-y-auto"
            >
              <div className="grid grid-cols-3 gap-3 items-center text-center bg-zinc-950 border border-zinc-800 rounded-xl p-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">
                    Goles Claro
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={resClaro}
                    onChange={(e) => setResClaro(Number(e.target.value) || 0)}
                    className="w-20 mx-auto bg-zinc-900 border border-zinc-700 rounded-xl py-2 text-center text-xl font-black text-white outline-none"
                  />
                </div>
                <span className="text-sm font-black text-amber-400 pt-4">
                  FINAL
                </span>
                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">
                    Goles Oscuro
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={resOscuro}
                    onChange={(e) => setResOscuro(Number(e.target.value) || 0)}
                    className="w-20 mx-auto bg-zinc-900 border border-zinc-700 rounded-xl py-2 text-center text-xl font-black text-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Figura / MVP del partido (+10 pts +15 a quien acertó)
                </label>
                <select
                  value={resMvp}
                  onChange={(e) => setResMvp(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
                >
                  <option value="">Seleccionar MVP</option>
                  {resultModalMatch.participants.map((p) => (
                    <option key={p.id} value={p.nombre}>
                      {p.nombre}
                    </option>
                  ))}
                </select>
              </div>

              {/* Asignación rápida de equipos */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-zinc-300">
                  Marcá quién jugó en cada equipo (Ganador +20 / Perdedor +8):
                </p>
                <div className="space-y-1.5">
                  {resultModalMatch.participants.map((p) => {
                    const inClaro = equipoClaroIds.includes(p.userId);
                    const inOscuro = equipoOscuroIds.includes(p.userId);
                    return (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs"
                      >
                        <span className="font-bold text-white">{p.nombre}</span>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleTeamMember('claro', p.userId)}
                            className={`px-2.5 py-1 rounded-lg font-bold border cursor-pointer ${
                              inClaro
                                ? 'bg-white text-black border-white'
                                : 'bg-zinc-900 text-zinc-400 border-zinc-700'
                            }`}
                          >
                            Claro
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleTeamMember('oscuro', p.userId)}
                            className={`px-2.5 py-1 rounded-lg font-bold border cursor-pointer ${
                              inOscuro
                                ? 'bg-emerald-500 text-pitch-950 border-emerald-400'
                                : 'bg-zinc-900 text-zinc-400 border-zinc-700'
                            }`}
                          >
                            Oscuro
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Premio / Desafío Tercer Tiempo (opcional)
                </label>
                <input
                  type="text"
                  value={resPremio}
                  onChange={(e) => setResPremio(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingResult}
                className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-pitch-950 font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                {savingResult && <Loader2 className="w-4 h-4 animate-spin" />}
                Confirmar resultado y actualizar Ranking
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
