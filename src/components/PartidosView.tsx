'use client';

import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Flame,
  Info,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { MatchBooking, PublicUserProfile } from '@/types/faltauno';

interface PartidosViewProps {
  matches: MatchBooking[];
  currentUser: PublicUserProfile | null;
  totalPlayers: number;
  totalVenues: number;
  totalCourts: number;
  onSelectMatch: (match: MatchBooking) => void;
  onOpenPublish: (mode: 'partido' | 'grupo') => void;
  onGoToCanchas: () => void;
}

type QuickChip = 'todos' | 'falta1' | 'hoy' | 'F5' | 'F7' | 'F11' | 'gratis';

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatFriendlyDate(iso: string) {
  const today = todayISO();
  if (iso === today) return 'Hoy';
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const tomorrow = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(d.getDate()).padStart(2, '0')}`;
  if (iso === tomorrow) return 'Mañana';
  const parts = iso.split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}`;
  return iso;
}

export default function PartidosView({
  matches,
  currentUser,
  totalPlayers,
  totalVenues,
  totalCourts,
  onSelectMatch,
  onOpenPublish,
  onGoToCanchas,
}: PartidosViewProps) {
  const [search, setSearch] = useState('');
  const [modalidad, setModalidad] = useState('Todos');
  const [nivel, setNivel] = useState('Todos');
  const [posicion, setPosicion] = useState('Todos');
  const [quickChip, setQuickChip] = useState<QuickChip>('todos');
  const [showFaq, setShowFaq] = useState(false);

  const today = useMemo(() => todayISO(), []);

  const activeMatches = useMemo(() => {
    return matches.filter(
      (m) => m.esPublico && m.estado !== 'cancelado' && m.estado !== 'jugado'
    );
  }, [matches]);

  const urgentCount = useMemo(
    () => activeMatches.filter((m) => m.cupoTotal - m.cupoOcupado === 1).length,
    [activeMatches]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeMatches.filter((m) => {
      const libres = Math.max(0, m.cupoTotal - m.cupoOcupado);

      if (quickChip === 'falta1' && libres !== 1) return false;
      if (quickChip === 'hoy' && m.fecha !== today) return false;
      if (quickChip === 'F5' && m.modalidad !== 'F5') return false;
      if (quickChip === 'F7' && m.modalidad !== 'F7') return false;
      if (quickChip === 'F11' && m.modalidad !== 'F11') return false;
      if (quickChip === 'gratis' && !m.esBonificado) return false;

      if (
        q &&
        !(
          m.venueNombre.toLowerCase().includes(q) ||
          m.courtNombre.toLowerCase().includes(q) ||
          m.barrio.toLowerCase().includes(q) ||
          m.organizadorNombre.toLowerCase().includes(q)
        )
      ) {
        return false;
      }
      if (modalidad !== 'Todos' && m.modalidad !== modalidad) return false;
      if (nivel !== 'Todos' && m.nivel !== nivel) return false;
      if (
        posicion !== 'Todos' &&
        !m.posicionesBuscadas.includes(posicion as never) &&
        !m.posicionesBuscadas.includes('Cualquiera')
      ) {
        return false;
      }
      return true;
    });
  }, [activeMatches, search, modalidad, nivel, posicion, quickChip, today]);

  function resetFilters() {
    setSearch('');
    setModalidad('Todos');
    setNivel('Todos');
    setPosicion('Todos');
    setQuickChip('todos');
  }

  const featuredMatch = useMemo(() => {
    return (
      activeMatches.find((m) => m.cupoTotal - m.cupoOcupado === 1) ||
      activeMatches[0] ||
      null
    );
  }, [activeMatches]);

  return (
    <section className="fade-in space-y-6">
      {/* ============================================ */}
      {/* HERO PRINCIPAL IMPACTANTE                    */}
      {/* ============================================ */}
      <div className="relative overflow-hidden rounded-3xl border border-emerald-500/30 hero-glow shadow-2xl">
        {/* Textura sutil tipo cancha */}
        <div className="absolute inset-0 pitch-grid-bg opacity-60 pointer-events-none" />
        <div className="absolute -right-24 -top-24 w-72 h-72 rounded-full border border-emerald-400/15 pointer-events-none" />
        <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full border border-emerald-400/10 pointer-events-none" />

        <div className="relative z-10 p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Izquierda: Mensaje principal + CTAs */}
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Zona Oeste • Padua, Ituzaingó, Castelar, Merlo y Morón
            </div>

            <div className="space-y-2.5">
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-[1.08]">
                Armá tu partido.{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-emerald-400 to-teal-300">
                  Completá la cancha.
                </span>
              </h2>
              <p className="text-zinc-300 text-sm sm:text-base max-w-xl leading-relaxed">
                Sumate solo o con amigos a partidos reales cerca tuyo, o elegí un
                horario en nuestros estadios para abrir un turno colaborativo con
                jugadores verificados por{' '}
                <strong className="text-white">Nivel Real</strong> y{' '}
                <strong className="text-sky-300">Fair Play</strong>.
              </p>
            </div>

            {/* CTAs principales */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => onOpenPublish('partido')}
                className="px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-pitch-950 font-black text-sm transition-all flex items-center gap-2 shadow-xl shadow-emerald-950/70 cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                Abrir un turno ahora
              </button>
              <button
                onClick={onGoToCanchas}
                className="px-5 py-3 rounded-2xl bg-zinc-900/90 hover:bg-zinc-800 border border-emerald-500/40 text-emerald-200 font-bold text-sm transition-all flex items-center gap-2 cursor-pointer"
              >
                <MapPin className="w-4 h-4 text-emerald-400" />
                Ver canchas libres
              </button>
              <button
                onClick={() => onOpenPublish('grupo')}
                className="px-4 py-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 font-semibold text-sm transition-all flex items-center gap-2 cursor-pointer"
              >
                <Users className="w-4 h-4 text-emerald-300" />
                Sumar mi grupo
              </button>
            </div>

            {/* Métricas en vivo */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
              <div className="bg-black/35 backdrop-blur-sm border border-white/10 rounded-2xl px-3.5 py-2.5">
                <p className="text-lg sm:text-xl font-black text-white">
                  {activeMatches.length}
                </p>
                <p className="text-[11px] text-zinc-400 font-medium">
                  Partidos activos
                </p>
              </div>
              <div className="bg-black/35 backdrop-blur-sm border border-amber-500/25 rounded-2xl px-3.5 py-2.5">
                <p className="text-lg sm:text-xl font-black text-amber-300 flex items-center gap-1">
                  {urgentCount}
                  {urgentCount > 0 && <Flame className="w-4 h-4" />}
                </p>
                <p className="text-[11px] text-zinc-400 font-medium">
                  Urgentes ¡Falta 1!
                </p>
              </div>
              <div className="bg-black/35 backdrop-blur-sm border border-white/10 rounded-2xl px-3.5 py-2.5">
                <p className="text-lg sm:text-xl font-black text-emerald-300">
                  {totalPlayers}
                </p>
                <p className="text-[11px] text-zinc-400 font-medium">
                  Jugadores registrados
                </p>
              </div>
              <div className="bg-black/35 backdrop-blur-sm border border-white/10 rounded-2xl px-3.5 py-2.5">
                <p className="text-lg sm:text-xl font-black text-white">
                  {totalVenues}{' '}
                  <span className="text-xs font-semibold text-zinc-400">
                    ({totalCourts})
                  </span>
                </p>
                <p className="text-[11px] text-zinc-400 font-medium">
                  Estadios (canchas)
                </p>
              </div>
            </div>
          </div>

          {/* Derecha: Tarjeta destacada "¡El partido más cerca de completarse!" */}
          <div className="lg:col-span-5">
            {featuredMatch ? (
              <div className="bg-[#0a1410]/90 backdrop-blur-md border border-emerald-500/35 rounded-3xl p-5 shadow-2xl space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2.5 py-1 rounded-full">
                    <Sparkles className="w-3.5 h-3.5" />
                    Partido destacado
                  </span>
                  <span className="text-xs font-extrabold text-emerald-300">
                    {featuredMatch.modalidad} • {featuredMatch.nivel}
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-black text-white">
                    {featuredMatch.venueNombre}
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                    {featuredMatch.courtNombre} • {featuredMatch.barrio}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 bg-black/40 border border-white/10 rounded-2xl p-3 text-xs">
                  <div>
                    <p className="text-zinc-500 font-medium">Cuándo</p>
                    <p className="text-white font-bold mt-0.5">
                      {formatFriendlyDate(featuredMatch.fecha)} •{' '}
                      {featuredMatch.horaInicio}hs
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-zinc-500 font-medium">Valor x jugador</p>
                    <p className="text-emerald-300 font-black text-sm mt-0.5">
                      {featuredMatch.esBonificado
                        ? 'Sin cargo'
                        : `$${featuredMatch.precioPorJugador.toLocaleString('es-AR')}`}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-zinc-300">
                      {Math.max(
                        0,
                        featuredMatch.cupoTotal - featuredMatch.cupoOcupado
                      ) === 1
                        ? '🔥 ¡Literalmente FALTA UNO!'
                        : `Quedan ${Math.max(
                            0,
                            featuredMatch.cupoTotal - featuredMatch.cupoOcupado
                          )} lugares libres`}
                    </span>
                    <span className="text-emerald-300">
                      {featuredMatch.cupoOcupado}/{featuredMatch.cupoTotal}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-zinc-900 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 rounded-full"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (featuredMatch.cupoOcupado /
                              featuredMatch.cupoTotal) *
                              100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                <button
                  onClick={() => onSelectMatch(featuredMatch)}
                  className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-pitch-950 font-black text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg shadow-emerald-950/60"
                >
                  Sumarme a este partido
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="bg-black/30 border border-emerald-500/25 rounded-3xl p-6 text-center space-y-3">
                <Trophy className="w-10 h-10 text-emerald-400 mx-auto" />
                <p className="text-base font-bold text-white">
                  ¡Sé el primero en abrir un turno hoy!
                </p>
                <button
                  onClick={() => onOpenPublish('partido')}
                  className="px-4 py-2 rounded-xl bg-emerald-500 text-pitch-950 text-xs font-extrabold cursor-pointer"
                >
                  Publicar primer partido
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ============================================ */}
      {/* CÓMO FUNCIONA (3 PASOS AMIGABLES)            */}
      {/* ============================================ */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {[
          {
            step: '1',
            title: 'Elegí cancha o partido',
            desc: 'Buscá un turno abierto cerca tuyo o abrí uno nuevo en un estadio libre.',
            icon: <Calendar className="w-4 h-4 text-emerald-400" />,
          },
          {
            step: '2',
            title: 'Sumá jugadores o amigos',
            desc: 'Anotate solo o con tu grupo (+1 a +5). El valor de la cancha se divide automático.',
            icon: <Users className="w-4 h-4 text-emerald-400" />,
          },
          {
            step: '3',
            title: 'Jugá y calificá Fair Play',
            desc: 'Al terminar el partido, puntuá Nivel Real, Puntualidad y Conducta de tus compañeros.',
            icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" />,
          },
        ].map((item) => (
          <div
            key={item.step}
            className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-4 flex items-start gap-3.5"
          >
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0 font-black text-emerald-300 text-sm">
              {item.icon}
            </div>
            <div>
              <p className="text-xs font-black text-white">
                <span className="text-emerald-400 mr-1">0{item.step}.</span>
                {item.title}
              </p>
              <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
                {item.desc}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Aclaración de Precio por jugador + FAQ */}
      <div className="bg-zinc-900/75 border border-emerald-900/40 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5">
            <Info className="w-4 h-4" />
          </div>
          <div className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
            <strong className="text-white">
              ¿Cómo funciona el precio por jugador?
            </strong>{' '}
            Es lo que{' '}
            <span className="text-emerald-400 font-semibold">
              paga cada jugador
            </span>{' '}
            para cubrir su parte del alquiler de la cancha (
            <strong>no es que le paguen a él</strong>). Si dice{' '}
            <em>&quot;Sin cargo&quot;</em>, es una invitación bonificada por el
            grupo.
          </div>
        </div>
        <button
          onClick={() => setShowFaq((v) => !v)}
          className="px-3.5 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 font-semibold text-xs sm:text-sm transition-all cursor-pointer shrink-0 self-start lg:self-auto"
        >
          {showFaq ? 'Ocultar FAQ' : 'Preguntas rápidas (FAQ)'}
        </button>
      </div>

      {showFaq && (
        <div className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-4 text-xs sm:text-sm text-zinc-300 space-y-2 fade-in">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-emerald-400">
              Preguntas rápidas sobre turnos, pagos y patotas
            </h3>
            <button
              onClick={() => setShowFaq(false)}
              className="text-zinc-500 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p>
            <strong className="text-white">
              • ¿Cómo se forma la reserva de la cancha?
            </strong>{' '}
            Cuando alguien abre un turno en una cancha, cada jugador que se
            anota suma cupo hasta completar el partido y confirmar la reserva en
            el complejo.
          </p>
          <p>
            <strong className="text-white">
              • ¿El precio por jugador se cobra o se paga?
            </strong>{' '}
            Se <strong>paga</strong>. Se divide el alquiler de la cancha entre
            los jugadores. Salvo invitaciones bonificadas (ej. arquero invitado
            sin cargo).
          </p>
          <p>
            <strong className="text-white">
              • ¿Puedo sumarme con amigos?
            </strong>{' '}
            Sí. En cualquier partido podés elegir{' '}
            <em>&quot;Sumarme con amigos&quot;</em> (+1 a +5 con
            nombres/posiciones) siempre que alcancen los cupos libres.
          </p>
        </div>
      )}

      {/* ============================================ */}
      {/* CHIPS RÁPIDOS + BUSCADOR                     */}
      {/* ============================================ */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {(
              [
                { id: 'todos', label: 'Todos los partidos' },
                { id: 'falta1', label: '🔥 ¡Falta 1!' },
                { id: 'hoy', label: '⚡ Hoy' },
                { id: 'F5', label: 'Fútbol 5' },
                { id: 'F7', label: 'Fútbol 7' },
                { id: 'F11', label: 'Fútbol 11' },
                { id: 'gratis', label: '🎁 Sin cargo' },
              ] as { id: QuickChip; label: string }[]
            ).map((chip) => {
              const active = quickChip === chip.id;
              return (
                <button
                  key={chip.id}
                  onClick={() => setQuickChip(chip.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer border ${
                    active
                      ? 'bg-emerald-500 text-pitch-950 border-emerald-400 shadow'
                      : 'bg-zinc-900/80 text-zinc-300 border-zinc-800 hover:border-emerald-700/60 hover:text-white'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
          <span className="text-xs font-semibold text-zinc-400">
            Mostrando <strong className="text-white">{filtered.length}</strong>{' '}
            de {activeMatches.length}
          </span>
        </div>

        <div className="bg-zinc-900/75 border border-zinc-800/90 rounded-2xl p-4 shadow-xl backdrop-blur-sm">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por barrio, club o cancha..."
                className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none transition-colors"
              />
            </div>

            <div className="md:col-span-2">
              <select
                value={modalidad}
                onChange={(e) => setModalidad(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl px-3 py-2.5 text-sm text-zinc-200 outline-none transition-colors cursor-pointer"
              >
                <option value="Todos">Modalidad: Todas</option>
                <option value="F5">Fútbol 5</option>
                <option value="F7">Fútbol 7</option>
                <option value="F11">Fútbol 11</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={nivel}
                onChange={(e) => setNivel(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl px-3 py-2.5 text-sm text-zinc-200 outline-none transition-colors cursor-pointer"
              >
                <option value="Todos">Nivel: Todos</option>
                <option value="Recreativo">Recreativo</option>
                <option value="Intermedio">Intermedio</option>
                <option value="Competitivo">Competitivo</option>
              </select>
            </div>

            <div className="md:col-span-3 flex gap-2">
              <select
                value={posicion}
                onChange={(e) => setPosicion(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500 rounded-xl px-3 py-2.5 text-sm text-zinc-200 outline-none transition-colors cursor-pointer"
              >
                <option value="Todos">Posición: Cualquiera</option>
                <option value="Arquero">Arquero</option>
                <option value="Defensor">Defensor</option>
                <option value="Mediocampista">Mediocampista</option>
                <option value="Delantero">Delantero</option>
                <option value="Cualquiera">Indistinto</option>
              </select>
              <button
                onClick={resetFilters}
                title="Limpiar filtros"
                className="px-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl transition-colors flex items-center justify-center shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================ */}
      {/* GRID DE TARJETAS DE PARTIDOS                 */}
      {/* ============================================ */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filtered.map((m) => {
            const libres = Math.max(0, m.cupoTotal - m.cupoOcupado);
            const pct = Math.min(
              100,
              Math.round((m.cupoOcupado / m.cupoTotal) * 100)
            );
            const isJoined = Boolean(
              currentUser &&
                m.participants.some((p) => p.userId === currentUser.id)
            );
            const faltaUno = libres === 1;
            const orgInitials = m.organizadorNombre
              .split(' ')
              .slice(0, 2)
              .map((w) => w[0])
              .join('')
              .toUpperCase();

            return (
              <article
                key={m.id}
                className={`bg-zinc-900/80 border rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-xl transition-all hover:-translate-y-0.5 group ${
                  faltaUno
                    ? 'border-amber-500/45 shadow-amber-950/30 hover:border-amber-400/70'
                    : 'border-zinc-800/90 hover:border-emerald-500/50'
                }`}
              >
                <div className="space-y-3.5">
                  {/* Top Badges */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-extrabold">
                        {m.modalidad}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-lg bg-zinc-800 text-zinc-200 text-xs font-semibold">
                        {m.nivel}
                      </span>
                    </div>

                    {faltaUno ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[11px] font-extrabold flex items-center gap-1 animate-pulse">
                        <Flame className="w-3 h-3" /> ¡FALTA 1!
                      </span>
                    ) : libres === 0 ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold">
                        Completo
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full bg-zinc-800 text-zinc-300 text-[11px] font-bold">
                        Faltan {libres}
                      </span>
                    )}
                  </div>

                  {/* Estadio y Cancha */}
                  <div>
                    <h3 className="text-base font-extrabold text-white group-hover:text-emerald-300 transition-colors leading-snug">
                      {m.venueNombre}
                    </h3>
                    <p className="text-xs text-zinc-400 mt-1 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      {m.courtNombre} • {m.barrio}
                    </p>
                  </div>

                  {/* Fecha, Hora y Costo */}
                  <div className="grid grid-cols-2 gap-2 bg-zinc-950/90 border border-zinc-800/80 rounded-xl p-3 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-zinc-200 font-bold">
                        <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                        {formatFriendlyDate(m.fecha)}
                      </div>
                      <div className="flex items-center gap-1.5 text-zinc-400">
                        <Clock className="w-3.5 h-3.5 text-emerald-400" />
                        {m.horaInicio} a {m.horaFin}hs
                      </div>
                    </div>
                    <div className="text-right flex flex-col justify-center">
                      <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
                        Por jugador
                      </span>
                      {m.esBonificado ? (
                        <span className="text-sm font-black text-emerald-400">
                          Sin cargo
                        </span>
                      ) : (
                        <span className="text-base font-black text-white">
                          ${m.precioPorJugador.toLocaleString('es-AR')}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Barra de cupo (reserva colaborativa) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-400">Cupo de la cancha</span>
                      <span className="font-bold text-zinc-200">
                        {m.cupoOcupado}/{m.cupoTotal} inscriptos
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800/80">
                      <div
                        className={`h-full rounded-full transition-all ${
                          faltaUno
                            ? 'bg-gradient-to-r from-amber-500 to-emerald-400'
                            : 'bg-gradient-to-r from-emerald-600 to-emerald-400'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Posiciones buscadas */}
                  <div className="flex flex-wrap gap-1.5">
                    {m.posicionesBuscadas.map((pos) => (
                      <span
                        key={pos}
                        className="px-2 py-0.5 rounded-md bg-pitch-900/90 border border-emerald-900/60 text-emerald-300/90 text-[11px] font-medium"
                      >
                        Busca: {pos}
                      </span>
                    ))}
                  </div>

                  {m.notas && (
                    <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                      &ldquo;{m.notas}&rdquo;
                    </p>
                  )}
                </div>

                {/* Footer acciones */}
                <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-zinc-800 text-emerald-300 text-[10px] font-black flex items-center justify-center shrink-0">
                      {orgInitials}
                    </span>
                    <span className="text-[11px] text-zinc-400 truncate">
                      {m.organizadorNombre}
                    </span>
                  </div>
                  <button
                    onClick={() => onSelectMatch(m)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                      isJoined
                        ? 'bg-emerald-950/70 border border-emerald-600/50 text-emerald-300 hover:bg-emerald-900/60'
                        : libres > 0
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-pitch-950 shadow-lg shadow-emerald-950/60'
                        : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300'
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    {isJoined
                      ? 'Ya estás • Ver'
                      : libres > 0
                      ? 'Sumarme / Amigos'
                      : 'Ver equipo'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-16 bg-zinc-900/40 rounded-2xl border border-dashed border-zinc-800">
          <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-zinc-800 flex items-center justify-center text-2xl">
            🥅
          </div>
          <h3 className="text-lg font-bold text-white">
            No encontramos partidos con esos filtros
          </h3>
          <p className="text-zinc-400 text-sm mt-1 mb-4">
            Probá buscando otra zona o publicá vos tu propio turno.
          </p>
          <button
            onClick={resetFilters}
            className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-sm font-medium transition-colors cursor-pointer"
          >
            Mostrar todos los partidos
          </button>
        </div>
      )}
    </section>
  );
}
