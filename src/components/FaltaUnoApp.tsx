'use client';

import { useMemo, useState } from 'react';
import {
  CalendarSearch,
  Database,
  LogIn,
  MapPin,
  Plus,
  Star,
  Trophy,
  User,
  Users,
} from 'lucide-react';
import AuthModal from '@/components/AuthModal';
import CalificarView from '@/components/CalificarView';
import CanchasView from '@/components/CanchasView';
import JoinMatchModal from '@/components/JoinMatchModal';
import JugadoresView from '@/components/JugadoresView';
import PartidosView from '@/components/PartidosView';
import PerfilView from '@/components/PerfilView';
import ProdeRankingView from '@/components/ProdeRankingView';
import PublishMatchModal from '@/components/PublishMatchModal';
import TacticalBoardModal from '@/components/TacticalBoardModal';
import type { AppBootstrapData, MatchBooking } from '@/types/faltauno';

type TabKey =
  | 'partidos'
  | 'jugadores'
  | 'canchas'
  | 'prode'
  | 'calificar'
  | 'perfil';

export default function FaltaUnoApp({ data }: { data: AppBootstrapData }) {
  const [activeTab, setActiveTab] = useState<TabKey>('partidos');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [tacticalMatchId, setTacticalMatchId] = useState<string | null>(null);
  const [publishState, setPublishState] = useState<{
    open: boolean;
    mode?: 'partido' | 'grupo';
    courtId?: string;
    fecha?: string;
    horaInicio?: string;
  }>({ open: false });

  const selectedMatch = useMemo<MatchBooking | null>(
    () => data.matches.find((m) => m.id === selectedMatchId) || null,
    [data.matches, selectedMatchId]
  );

  const tacticalMatch = useMemo<MatchBooking | null>(
    () => data.matches.find((m) => m.id === tacticalMatchId) || null,
    [data.matches, tacticalMatchId]
  );

  // Cantidad de compañeros pendientes de calificar
  const pendingRatingsCount = useMemo(() => {
    if (!data.currentUser) return 0;
    let count = 0;
    const played = data.matches.filter(
      (m) =>
        m.estado === 'jugado' &&
        m.participants.some((p) => p.userId === data.currentUser?.id)
    );
    for (const m of played) {
      for (const p of m.participants) {
        if (p.userId === data.currentUser.id) continue;
        const rated = data.ratings.some(
          (r) =>
            r.matchId === m.id &&
            r.evaluadorId === data.currentUser?.id &&
            r.evaluadoId === p.userId
        );
        if (!rated) count++;
      }
    }
    return count;
  }, [data.matches, data.ratings, data.currentUser]);

  function handleOpenPublish(mode: 'partido' | 'grupo' = 'partido') {
    if (!data.currentUser) {
      setAuthModalOpen(true);
      return;
    }
    setPublishState({ open: true, mode });
  }

  function handleReserveSlot(
    courtId: string,
    fecha: string,
    horaInicio: string
  ) {
    if (!data.currentUser) {
      setAuthModalOpen(true);
      return;
    }
    setPublishState({
      open: true,
      mode: 'partido',
      courtId,
      fecha,
      horaInicio,
    });
  }

  const navItems: {
    key: TabKey;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    {
      key: 'partidos',
      label: 'Partidos',
      icon: <CalendarSearch className="w-4 h-4" />,
    },
    {
      key: 'jugadores',
      label: 'Jugadores',
      icon: <Users className="w-4 h-4" />,
    },
    {
      key: 'canchas',
      label: 'Canchas',
      icon: <MapPin className="w-4 h-4" />,
    },
    {
      key: 'prode',
      label: 'Prode',
      icon: <Trophy className="w-4 h-4" />,
    },
    {
      key: 'calificar',
      label: 'Calificar',
      icon: <Star className="w-4 h-4" />,
      badge: pendingRatingsCount,
    },
    {
      key: 'perfil',
      label: 'Mi Perfil',
      icon: <User className="w-4 h-4" />,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* NAVBAR SUPERIOR (fiel al prototipo + acceso usuario) */}
      <header className="sticky top-0 z-40 backdrop-blur-md bg-[#090d0b]/85 border-b border-emerald-900/40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Logo */}
          <div
            className="flex items-center gap-2.5 cursor-pointer shrink-0"
            onClick={() => setActiveTab('partidos')}
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-900/50 text-pitch-950 font-extrabold text-xl">
              ⚽
            </div>
            <div className="leading-tight">
              <h1 className="text-lg font-extrabold tracking-tight text-white">
                Falta <span className="text-emerald-400">Uno</span>
              </h1>
              <p className="text-[11px] font-medium text-emerald-300/70 tracking-wide uppercase">
                Zona Oeste • GBA
              </p>
            </div>
          </div>

          {/* Navegación Desktop */}
          <nav className="hidden lg:flex items-center gap-1 bg-zinc-900/80 p-1 rounded-xl border border-zinc-800">
            {navItems.map((item) => {
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  onClick={() => setActiveTab(item.key)}
                  className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer ${
                    active
                      ? 'bg-emerald-500 text-pitch-950 shadow'
                      : 'text-zinc-300 hover:text-white hover:bg-zinc-800/70'
                  }`}
                >
                  {item.icon}
                  {item.label}
                  {item.badge && item.badge > 0 ? (
                    <span className="ml-0.5 px-1.5 py-0.5 text-[10px] font-extrabold bg-amber-500 text-black rounded-full">
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Acciones derecha */}
          <div className="flex items-center gap-2">
            <span
              title={
                data.storageMode === 'google-sheets'
                  ? 'Conectado a Google Sheets'
                  : 'Modo Prueba Piloto Local'
              }
              className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-900/90 border border-zinc-800 text-[11px] font-semibold text-zinc-400"
            >
              <Database className="w-3.5 h-3.5 text-emerald-400" />
              {data.storageMode === 'google-sheets' ? 'Sheets' : 'Piloto'}
            </span>

            {data.currentUser ? (
              <button
                onClick={() => setActiveTab('perfil')}
                className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-200 cursor-pointer"
              >
                <span className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center font-extrabold">
                  {data.currentUser.apodo.slice(0, 1).toUpperCase()}
                </span>
                <span className="max-w-[90px] truncate">
                  {data.currentUser.apodo}
                </span>
              </button>
            ) : (
              <button
                onClick={() => setAuthModalOpen(true)}
                className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-emerald-800/60 text-emerald-300 font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Ingresar</span>
              </button>
            )}

            <button
              onClick={() => handleOpenPublish('partido')}
              className="px-3.5 sm:px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-pitch-950 font-extrabold text-xs sm:text-sm transition-all flex items-center gap-1.5 shadow-lg shadow-emerald-950/80 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span className="hidden sm:inline">Publicar Partido</span>
              <span className="sm:hidden">Publicar</span>
            </button>
          </div>
        </div>
      </header>

      {/* CONTENIDO PRINCIPAL */}
      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 flex-1">
        {activeTab === 'partidos' && (
          <PartidosView
            matches={data.matches}
            currentUser={data.currentUser}
            totalPlayers={data.users.length}
            totalVenues={data.venues.length}
            totalCourts={data.courts.length}
            onSelectMatch={(m) => setSelectedMatchId(m.id)}
            onOpenTactical={(m) => setTacticalMatchId(m.id)}
            onOpenPublish={(mode) => handleOpenPublish(mode)}
            onGoToCanchas={() => setActiveTab('canchas')}
            onGoToProde={() => setActiveTab('prode')}
          />
        )}

        {activeTab === 'jugadores' && (
          <JugadoresView
            users={data.users}
            availability={data.availability}
            matches={data.matches}
            currentUser={data.currentUser}
            onRequireAuth={() => setAuthModalOpen(true)}
          />
        )}

        {activeTab === 'canchas' && (
          <CanchasView
            venues={data.venues}
            courts={data.courts}
            matches={data.matches}
            currentUser={data.currentUser}
            onReserveSlot={handleReserveSlot}
            onSelectMatch={(m) => setSelectedMatchId(m.id)}
            onRequireAuth={() => setAuthModalOpen(true)}
          />
        )}

        {activeTab === 'prode' && (
          <ProdeRankingView
            users={data.users}
            matches={data.matches}
            prode={data.prode}
            resultados={data.resultados}
            currentUser={data.currentUser}
            onRequireAuth={() => setAuthModalOpen(true)}
          />
        )}

        {activeTab === 'calificar' && (
          <CalificarView
            matches={data.matches}
            ratings={data.ratings}
            currentUser={data.currentUser}
            onRequireAuth={() => setAuthModalOpen(true)}
          />
        )}

        {activeTab === 'perfil' && (
          <PerfilView
            currentUser={data.currentUser}
            matches={data.matches}
            storageMode={data.storageMode}
            onRequireAuth={() => setAuthModalOpen(true)}
          />
        )}
      </main>

      {/* NAVEGACIÓN INFERIOR MOBILE */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#090d0b]/95 backdrop-blur-md border-t border-emerald-900/40 px-1.5 py-2">
        <div className="max-w-lg mx-auto grid grid-cols-6 gap-0.5">
          {navItems.map((item) => {
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                onClick={() => setActiveTab(item.key)}
                className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                  active
                    ? 'text-emerald-400 bg-emerald-950/60'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {item.icon}
                <span className="mt-0.5 truncate">{item.label}</span>
                {item.badge && item.badge > 0 ? (
                  <span className="absolute top-0.5 right-2 px-1.5 py-0.2 text-[9px] font-extrabold bg-amber-500 text-black rounded-full">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </nav>

      {/* MODALES */}
      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />

      <PublishMatchModal
        open={publishState.open}
        onClose={() => setPublishState({ open: false })}
        venues={data.venues}
        courts={data.courts}
        existingMatches={data.matches}
        preset={publishState}
      />

      <JoinMatchModal
        match={selectedMatch}
        currentUser={data.currentUser}
        onClose={() => setSelectedMatchId(null)}
        onRequireAuth={() => setAuthModalOpen(true)}
        onOpenTactical={(m) => setTacticalMatchId(m.id)}
      />

      <TacticalBoardModal
        match={tacticalMatch}
        users={data.users}
        onClose={() => setTacticalMatchId(null)}
      />
    </div>
  );
}
